"""Phase 7 coverage: setup nudges + activation triggers."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import RequestFactory, TestCase, override_settings
from django.utils import timezone

from apps.ai.models import Call, CallKind, CallStatus, CallType
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.projects.models.project import SetupStatus
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationDispatcher


def _seed_user_and_project(
    *, setup_status=SetupStatus.INCOMPLETE,
    age_hours: int = 0,
) -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='ph7@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        setup_status=setup_status,
    )
    if age_hours:
        Project.objects.filter(pk=project.pk).update(
            created_at=timezone.now() - timedelta(hours=age_hours),
        )
        project.refresh_from_db()
    return user, project


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AccountWelcomeSignalTests(TestCase):
    def test_login_signal_dispatches_account_welcome(self) -> None:
        from django.contrib.auth import login
        # Use the signal directly — calling Django's login() requires
        # session middleware which would balloon the test fixture.
        from django.contrib.auth.signals import user_logged_in

        user, _ = _seed_user_and_project()
        request = RequestFactory().get('/')
        user_logged_in.send(sender=user.__class__, request=request, user=user)
        receipts = NotificationReceipt.objects.filter(
            user=user,
            event_kind=NotificationEvent.ACCOUNT_WELCOME.value,
        )
        self.assertEqual(receipts.count(), 1)
        self.assertIn('Welcome', receipts.first().title)

    def test_repeat_logins_dedupe_to_single_receipt(self) -> None:
        from django.contrib.auth.signals import user_logged_in

        user, _ = _seed_user_and_project()
        request = RequestFactory().get('/')
        for _ in range(3):
            user_logged_in.send(
                sender=user.__class__, request=request, user=user,
            )
        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=user,
                event_kind=NotificationEvent.ACCOUNT_WELCOME.value,
            ).count(),
            1,
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class ProjectSetupIncompleteSweepTests(TestCase):
    def test_dispatches_for_aged_incomplete_project(self) -> None:
        from apps.notifications.tasks.project_setup_incomplete import (
            project_setup_incomplete_sweep,
        )

        user, project = _seed_user_and_project(age_hours=48)
        result = project_setup_incomplete_sweep()
        self.assertEqual(result['projects_nudged'], 1)
        receipts = NotificationReceipt.objects.filter(
            user=user,
            event_kind=NotificationEvent.PROJECT_SETUP_INCOMPLETE_NUDGE.value,
        )
        self.assertEqual(receipts.count(), 1)
        self.assertIn(str(project.pk), receipts.first().subject_id)

    def test_skips_fresh_projects_younger_than_24h(self) -> None:
        from apps.notifications.tasks.project_setup_incomplete import (
            project_setup_incomplete_sweep,
        )

        _seed_user_and_project(age_hours=1)
        result = project_setup_incomplete_sweep()
        self.assertEqual(result['projects_nudged'], 0)

    def test_skips_completed_projects(self) -> None:
        from apps.notifications.tasks.project_setup_incomplete import (
            project_setup_incomplete_sweep,
        )

        _seed_user_and_project(
            setup_status=SetupStatus.COMPLETE, age_hours=48,
        )
        result = project_setup_incomplete_sweep()
        self.assertEqual(result['projects_nudged'], 0)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class CodebaseStudyDoneDispatchTests(TestCase):
    """`codebase_study_done` is retired — nothing emits it now that
    building a sandbox is a clone. Its handler is kept so a receipt
    written before that change still resolves one at delivery time,
    and this is the test that says so."""

    def test_email_is_skipped_for_in_app_only_event(self) -> None:
        from django.core import mail
        from apps.notifications.tasks import deliver_notification

        user, project = _seed_user_and_project()
        receipt = NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.CODEBASE_STUDY_DONE,
            subject_id=str(project.pk),
            context={'project_id': str(project.pk)},
        )
        self.assertIsNotNone(receipt)
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'in_app_only')
        self.assertEqual(len(mail.outbox), 0)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class SprintKickoffScheduledHandlerRenderTests(TestCase):
    def test_renders(self) -> None:
        user, project = _seed_user_and_project()
        sprint = Sprint.objects.create(
            project=project, number=1, name='Auth & onboarding',
            status=SprintStatus.PLANNED,
            start_date=date.today(),
            end_date=date.today() + timedelta(days=14),
        )
        call = Call.objects.create(
            user=user, project=project,
            kind=CallKind.ONE_TO_ONE, type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            title='Sprint kickoff',
            scheduled_at=timezone.now() + timedelta(hours=2),
            scheduled_duration_minutes=30,
            ceremony_kind='sprint_kickoff',
        )
        receipt = NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.SPRINT_KICKOFF_SCHEDULED,
            subject_id=f'{sprint.pk}:{call.pk}',
            context={
                'project_id': str(project.pk),
                'call_id': str(call.pk),
                'sprint_id': str(sprint.pk),
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('kickoff', receipt.title.lower())


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryPhase7Tests(TestCase):
    def test_registry_includes_phase7_events(self) -> None:
        from apps.notifications.handlers.registry import registered_events
        events = set(registered_events())
        for slug in (
            'project_setup_incomplete_nudge',
            'codebase_study_done',
            'account_welcome',
            'sprint_kickoff_scheduled',
            'meeting_starting_now',
        ):
            self.assertIn(slug, events)
