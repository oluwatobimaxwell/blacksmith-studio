"""Behaviour for the dispatcher + Celery delivery loop.

Covers the Phase 1 contract:
  - Dispatch writes a receipt synchronously inside the txn.
  - Pre-rendered title / body land on the row.
  - Duplicate dispatch on the same (user, event, subject) is a no-op.
  - The deliver task fans out to the email channel.
  - Preferences gate the email channel; in-app always lands.
  - Re-running the deliver task on a row with email_dispatched_at
    no-ops the email send.
"""

from __future__ import annotations

from datetime import date, timedelta

from django.core import mail
from django.test import TestCase, override_settings

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationPreference, NotificationReceipt
from apps.notifications.services import NotificationDispatcher, NotificationService
from apps.notifications.tasks import deliver_notification


def _user_project_sprint() -> tuple[CustomUser, Project, Sprint]:
    user = CustomUser.objects.create_user(
        email='dispatch@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    sprint = Sprint.objects.create(
        project=project, number=3, name='Patient charts',
        status=SprintStatus.ACTIVE,
        start_date=date.today(),
        end_date=date.today() + timedelta(days=14),
    )
    return user, project, sprint


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class NotificationDispatcherTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _user_project_sprint()
        mail.outbox = []

    def _dispatch_sprint_started(self) -> NotificationReceipt | None:
        return NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.SPRINT_STARTED,
            subject_id=str(self.sprint.id),
            context={
                'sprint_id': str(self.sprint.id),
                'project_id': str(self.project.id),
            },
        )

    def test_dispatch_should_write_receipt_with_prerendered_title(self) -> None:
        receipt = self._dispatch_sprint_started()
        self.assertIsNotNone(receipt)
        self.assertEqual(receipt.event_kind, 'sprint_started')
        self.assertIn('Patient charts', receipt.title)
        self.assertIn('kicked off', receipt.body)
        self.assertIn(str(self.sprint.id), receipt.action_url)
        self.assertEqual(receipt.subject_id, str(self.sprint.id))

    def test_dispatch_should_be_idempotent_on_duplicate_subject(self) -> None:
        first = self._dispatch_sprint_started()
        second = self._dispatch_sprint_started()
        self.assertIsNotNone(first)
        self.assertIsNone(second)  # deduped
        self.assertEqual(
            NotificationReceipt.objects.filter(user=self.user).count(),
            1,
        )

    def test_notify_facade_derives_subject_id_from_context(self) -> None:
        # The backwards-compatible NotificationService still derives
        # subject_id from the context — same dedupe key.
        NotificationService().notify(
            user=self.user,
            event=NotificationEvent.SPRINT_STARTED,
            context={
                'sprint_id': str(self.sprint.id),
                'project_id': str(self.project.id),
            },
        )
        receipt = NotificationReceipt.objects.get(user=self.user)
        self.assertEqual(receipt.subject_id, str(self.sprint.id))


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DeliverNotificationTaskTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _user_project_sprint()
        mail.outbox = []

    def _create_receipt(self) -> NotificationReceipt:
        return NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.SPRINT_STARTED,
            subject_id=str(self.sprint.id),
            context={
                'sprint_id': str(self.sprint.id),
                'project_id': str(self.project.id),
            },
        )

    def test_deliver_should_send_email_and_stamp_dispatched_at(self) -> None:
        receipt = self._create_receipt()
        mail.outbox = []  # ignore the auto-queued send from dispatch
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'delivered')
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [self.user.email])
        self.assertIn('Patient charts', mail.outbox[0].subject)
        self.assertTrue(mail.outbox[0].alternatives)  # HTML attached
        receipt.refresh_from_db()
        self.assertIsNotNone(receipt.email_dispatched_at)

    def test_deliver_should_noop_on_already_dispatched(self) -> None:
        receipt = self._create_receipt()
        deliver_notification(str(receipt.id))
        mail.outbox = []
        # Re-run — channel should see email_dispatched_at and skip.
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'delivered')
        self.assertEqual(len(mail.outbox), 0)

    def test_deliver_should_skip_email_when_preference_disabled(self) -> None:
        NotificationPreference.objects.create(
            user=self.user,
            category=NotificationCategory.SPRINTS,
            email_enabled=False,
        )
        receipt = self._create_receipt()
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'in_app_only')
        self.assertEqual(len(mail.outbox), 0)
        receipt.refresh_from_db()
        # Receipt still exists for the in-app inbox; just no email.
        self.assertIsNone(receipt.email_dispatched_at)

    def test_deliver_should_noop_on_vanished_receipt(self) -> None:
        result = deliver_notification(
            '00000000-0000-0000-0000-000000000000',
        )
        self.assertEqual(result, {'status': 'vanished'})


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DispatcherFallbackTests(TestCase):
    def setUp(self) -> None:
        self.user, _, self.sprint = _user_project_sprint()

    def test_dispatch_falls_back_to_empty_receipt_when_prerender_raises(
        self,
    ) -> None:
        """Regression: a buggy `prerender` used to crash the
        triggering request. Dispatcher should swallow + log + still
        land an audit row so the inbox stays consistent."""
        from unittest.mock import patch

        with patch(
            'apps.notifications.handlers.sprints.sprint_started.'
            'SprintStartedNotification.prerender',
            side_effect=RuntimeError('handler exploded'),
        ):
            receipt = NotificationDispatcher().dispatch(
                user=self.user,
                event=NotificationEvent.SPRINT_STARTED,
                subject_id=str(self.sprint.id),
                context={'sprint_id': str(self.sprint.id)},
            )
        self.assertIsNotNone(receipt)
        # Title falls back to the event name; body is empty.
        self.assertEqual(receipt.title, 'sprint_started')
        self.assertEqual(receipt.body, '')


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryTests(TestCase):
    def test_all_phase1_to_phase9_handlers_should_be_registered(self) -> None:
        from apps.notifications.handlers.registry import registered_events

        events = set(registered_events())
        self.assertGreaterEqual(
            events,
            {
                # Phase 1 — project planning surface
                'project_plan_ready',
                'sprint_tasks_drafted',
                'sprint_started',
                'next_sprint_ready',
                # Phase 2 — sprint lifecycle
                'sprint_completed',
                'sprint_ending_soon',
                'sprint_missed_retro',
                # Phase 2 — meetings
                'meeting_scheduled',
                'meeting_reminder_15m',
                'meeting_missed',
                'meeting_completed_summary',
                # Phase 4 — channels & DMs
                'channel_mentioned',
                'dm_unread_digest',
                # Task thread
                'task_comment_posted',
                'task_assigned',
                'pr_review_completed',
                'pr_review_no_changes',
                # Studio chats
                'studio_chat_needs_answer',
                'studio_chat_reply_done',
                'studio_chat_stopped',
                'studio_chat_reviewed',
                # Phase 5 — documents
                'doc_published',
                'doc_digest',
                # Phase 7 — setup + activation
                'project_setup_incomplete_nudge',
                'codebase_study_done',
                'account_welcome',
                'sprint_kickoff_scheduled',
                'roadmap_ready',
                'meeting_starting_now',
                # Phase 8 — account + calls + auth-grade
                'call_ended_summary',
                'new_device_sign_in',
                'email_verify',
                'password_reset',
                # Phase 9 — billing fold (audit only)
                'payment_succeeded',
                'payment_failed',
                'payment_failed_reminder',
                'trial_ending',
                'subscription_cancelled',
                'plan_changed',
                'low_balance_warning',
                # Phase 9 — academy fold (audit only)
                'academy_manager_invited',
                'academy_manager_invite_accepted',
                'academy_manager_revoked',
                'academy_enrollment_invited',
                'academy_enrollment_accepted',
                'academy_enrollment_revoked',
                # Multi-user projects — admin assignment
                'project_member_assigned',
                # Standups overnight pipeline — team roll-up, folded
                # into the single morning digest
                'team_activity_digest',
                'morning_digest',
            },
        )
