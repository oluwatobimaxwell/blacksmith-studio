"""Render + dispatch coverage for the Phase 2 notification handlers.

Each handler gets a single smoke test: prerender lands a title /
body / action_url, and render returns a non-empty subject + HTML.
Mostly guarding against template-name typos and missing template
context keys — the deeper copy lives in the templates themselves
and isn't worth pinning here.
"""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.ai.models import Call, CallKind, CallStatus, CallType
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.services import NotificationDispatcher


def _seed_user_project_sprint() -> tuple[CustomUser, Project, Sprint]:
    user = CustomUser.objects.create_user(
        email='phase2@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    sprint = Sprint.objects.create(
        project=project, number=2, name='Onboarding cleanup',
        status=SprintStatus.ACTIVE,
        start_date=date.today(),
        end_date=date.today() + timedelta(days=14),
    )
    return user, project, sprint


def _seed_scheduled_call(user: CustomUser, project: Project) -> Call:
    return Call.objects.create(
        user=user, project=project,
        kind=CallKind.ONE_TO_ONE,
        type=CallType.SCHEDULED,
        status=CallStatus.SCHEDULED,
        title='Sprint planning',
        agenda={'title': 'Sprint planning'},
        scheduled_at=timezone.now() + timedelta(hours=2),
        scheduled_duration_minutes=30,
        timezone='UTC',
    )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class SprintLifecycleHandlerTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed_user_project_sprint()

    def _dispatch(self, event: NotificationEvent):
        return NotificationDispatcher().dispatch(
            user=self.user,
            event=event,
            subject_id=str(self.sprint.id),
            context={
                'project_id': str(self.project.id),
                'sprint_id': str(self.sprint.id),
            },
        )

    def test_sprint_completed_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.SPRINT_COMPLETED)
        self.assertIsNotNone(receipt)
        self.assertIn('wrapped', receipt.title)
        self.assertIn(str(self.sprint.id), receipt.action_url)

    def test_sprint_ending_soon_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.SPRINT_ENDING_SOON)
        self.assertIsNotNone(receipt)
        self.assertIn('tomorrow', receipt.title.lower())

    def test_sprint_missed_retro_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.SPRINT_MISSED_RETRO)
        self.assertIsNotNone(receipt)
        self.assertIn('retro', receipt.title.lower())


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class MeetingHandlerTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, _ = _seed_user_project_sprint()
        self.call = _seed_scheduled_call(self.user, self.project)

    def _dispatch(self, event: NotificationEvent):
        return NotificationDispatcher().dispatch(
            user=self.user,
            event=event,
            subject_id=str(self.call.id),
            context={
                'project_id': str(self.project.id),
                'call_id': str(self.call.id),
            },
        )

    def test_meeting_scheduled_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.MEETING_SCHEDULED)
        self.assertIsNotNone(receipt)
        self.assertIn('Sprint planning', receipt.title)
        self.assertIn(str(self.call.id), receipt.action_url)

    def test_meeting_reminder_15m_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.MEETING_REMINDER_15M)
        self.assertIsNotNone(receipt)
        self.assertIn('15 minutes', receipt.title)
        # Reminder CTA points at the live room, not the calendar.
        self.assertIn('/live', receipt.action_url)

    def test_meeting_missed_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.MEETING_MISSED)
        self.assertIsNotNone(receipt)
        self.assertIn('missed', receipt.title.lower())

    def test_meeting_completed_summary_should_render(self) -> None:
        receipt = self._dispatch(NotificationEvent.MEETING_COMPLETED_SUMMARY)
        self.assertIsNotNone(receipt)
        self.assertIn('summary', receipt.title.lower())


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class MeetingReminderTaskTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, _ = _seed_user_project_sprint()

    def test_reminder_should_dispatch_for_future_call(self) -> None:
        from apps.notifications.tasks.meeting_reminder import send_meeting_reminder_15m

        call = _seed_scheduled_call(self.user, self.project)
        result = send_meeting_reminder_15m(str(call.id))
        self.assertEqual(result['status'], 'queued')

    def test_reminder_should_noop_when_call_already_started(self) -> None:
        from apps.notifications.tasks.meeting_reminder import send_meeting_reminder_15m

        call = Call.objects.create(
            user=self.user, project=self.project,
            kind=CallKind.ONE_TO_ONE, type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            agenda={'title': 'Already started'},
            scheduled_at=timezone.now() - timedelta(minutes=1),
            scheduled_duration_minutes=30,
        )
        result = send_meeting_reminder_15m(str(call.id))
        self.assertEqual(result['status'], 'already_started')

    def test_reminder_should_noop_when_call_no_longer_scheduled(
        self,
    ) -> None:
        from apps.notifications.tasks.meeting_reminder import send_meeting_reminder_15m

        call = _seed_scheduled_call(self.user, self.project)
        call.status = CallStatus.CANCELLED
        call.save(update_fields=['status'])
        result = send_meeting_reminder_15m(str(call.id))
        self.assertEqual(result['status'], 'not_scheduled')

    def test_reminder_should_noop_on_vanished_call(self) -> None:
        from apps.notifications.tasks.meeting_reminder import send_meeting_reminder_15m

        result = send_meeting_reminder_15m(
            '00000000-0000-0000-0000-000000000000',
        )
        self.assertEqual(result, {'status': 'vanished'})


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class SprintEndingSoonSweepTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, _ = _seed_user_project_sprint()

    def test_sweep_should_notify_for_sprint_ending_tomorrow(self) -> None:
        from apps.notifications.tasks.sprint_ending_soon import sprint_ending_soon_sweep

        # The base sprint is ACTIVE but ends in 14d (not tomorrow), so
        # it should be skipped. Only the second active sprint, ending
        # tomorrow, should trigger.
        Sprint.objects.create(
            project=self.project, number=99, name='Edge sprint',
            code='EDGE',
            status=SprintStatus.ARCHIVED,
            start_date=date.today() - timedelta(days=28),
            end_date=date.today() - timedelta(days=14),
        )
        Sprint.objects.filter(project=self.project).update(
            status=SprintStatus.PLANNED,
        )
        Sprint.objects.create(
            project=self.project, number=100, name='Final dash',
            code='DASH',
            status=SprintStatus.ACTIVE,
            start_date=date.today() - timedelta(days=13),
            end_date=date.today() + timedelta(days=1),
        )
        result = sprint_ending_soon_sweep()
        self.assertEqual(result['sprints_notified'], 1)

    def test_sweep_should_noop_when_nothing_ends_tomorrow(self) -> None:
        from apps.notifications.tasks.sprint_ending_soon import sprint_ending_soon_sweep

        result = sprint_ending_soon_sweep()
        self.assertEqual(result['sprints_notified'], 0)

    def test_sweep_should_skip_inactive_sprints(self) -> None:
        from apps.notifications.tasks.sprint_ending_soon import sprint_ending_soon_sweep

        Sprint.objects.create(
            project=self.project, number=42, name='Planned sprint',
            status=SprintStatus.PLANNED,
            start_date=date.today(),
            end_date=date.today() + timedelta(days=1),
        )
        result = sprint_ending_soon_sweep()
        self.assertEqual(result['sprints_notified'], 0)
