"""Phase 8 coverage: CALL_ENDED_SUMMARY trigger + handler render
for the 3 auth-grade scaffolds + the `bypass_preferences` deliver
behaviour."""

from __future__ import annotations

from django.core import mail
from django.test import TestCase, override_settings

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationPreference
from apps.notifications.services import NotificationDispatcher
from apps.notifications.tasks import deliver_notification


def _seed_user_and_project() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='ph8@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class BypassPreferencesDeliveryTests(TestCase):
    def setUp(self) -> None:
        self.user, _ = _seed_user_and_project()
        # User has muted the SPRINTS category (which auth-grade
        # handlers are slotted under as a placeholder).
        from apps.notifications.enums import NotificationCategory
        NotificationPreference.objects.create(
            user=self.user,
            category=NotificationCategory.SPRINTS,
            email_enabled=False,
        )
        mail.outbox = []

    def test_email_verify_ships_despite_muted_preference(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.EMAIL_VERIFY,
            subject_id=str(self.user.pk),
            context={'verify_url': 'https://example.com/verify'},
        )
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'delivered')
        self.assertEqual(len(mail.outbox), 1)

    def test_password_reset_ships_despite_muted_preference(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.PASSWORD_RESET,
            subject_id=f'{self.user.pk}:reset',
            context={'reset_url': 'https://example.com/reset'},
        )
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'delivered')
        self.assertEqual(len(mail.outbox), 1)

    def test_new_device_sign_in_ships_despite_muted_preference(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.NEW_DEVICE_SIGN_IN,
            subject_id=f'{self.user.pk}:laptop',
            context={
                'device_label': 'Chrome on macOS',
                'location': 'Lagos, NG',
                'when': '2026-06-21 14:32 UTC',
            },
        )
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'delivered')
        self.assertEqual(len(mail.outbox), 1)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class Phase8HandlerRenderTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_call_ended_summary_renders(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.CALL_ENDED_SUMMARY,
            subject_id='call-1',
            context={
                'call_id': 'call-1',
                'project_id': str(self.project.pk),
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('summary', receipt.title.lower())

    def test_new_device_sign_in_renders(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.NEW_DEVICE_SIGN_IN,
            subject_id='device-1',
            context={
                'device_label': 'Safari on iPhone',
                'location': 'Berlin, DE',
                'when': '2026-06-21 09:00 UTC',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('Safari on iPhone', receipt.title)

    def test_email_verify_renders(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.EMAIL_VERIFY,
            subject_id=str(self.user.pk),
            context={'verify_url': 'https://example.com/verify'},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('verify', receipt.title.lower())
        self.assertEqual(receipt.action_url, 'https://example.com/verify')

    def test_password_reset_renders(self) -> None:
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.PASSWORD_RESET,
            subject_id=f'{self.user.pk}:reset',
            context={'reset_url': 'https://example.com/reset'},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('reset', receipt.title.lower())
        self.assertEqual(receipt.action_url, 'https://example.com/reset')


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryPhase8Tests(TestCase):
    def test_registry_includes_phase8_events(self) -> None:
        from apps.notifications.handlers.registry import registered_events
        events = set(registered_events())
        for slug in (
            'call_ended_summary',
            'new_device_sign_in',
            'email_verify',
            'password_reset',
        ):
            self.assertIn(slug, events)
