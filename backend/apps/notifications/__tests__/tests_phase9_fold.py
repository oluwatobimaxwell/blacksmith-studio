"""Phase 9 — audit-only handler render + dispatch dedupe + audit-only
delivery behaviour (no email re-send)."""

from __future__ import annotations

from django.core import mail
from django.test import TestCase, override_settings

from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationDispatcher
from apps.notifications.tasks import deliver_notification


def _user() -> CustomUser:
    return CustomUser.objects.create_user(
        email='ph9@example.com', password='x', first_name='Mae',
    )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class BillingFoldRenderTests(TestCase):
    def setUp(self) -> None:
        self.user = _user()

    def _dispatch(self, event, context):
        return NotificationDispatcher().dispatch(
            user=self.user, event=event,
            subject_id=context.get('subject_id', ''),
            context=context,
        )

    def test_payment_succeeded_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.PAYMENT_SUCCEEDED,
            {'subject_id': 'inv-1', 'plan_label': 'Premium'},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('Premium', receipt.title)

    def test_payment_failed_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.PAYMENT_FAILED,
            {'subject_id': 'inv-2', 'plan_label': 'Premium', 'day': 1},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('failed', receipt.title.lower())

    def test_payment_failed_reminder_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.PAYMENT_FAILED_REMINDER,
            {'subject_id': 'inv-3:d7', 'day': 7},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('past due', receipt.title.lower())

    def test_trial_ending_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.TRIAL_ENDING,
            {'subject_id': 'sub-1', 'days_remaining': 2, 'plan_label': 'Premium'},
        )
        self.assertIsNotNone(receipt)
        self.assertEqual(receipt.title, 'Your free trial ends in 2 days')

    def test_trial_ending_names_the_free_plan_it_moves_to(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.TRIAL_ENDING,
            {'subject_id': 'sub-4', 'days_remaining': 2, 'free_plan_label': 'Free'},
        )
        self.assertIn('move to the Free plan and can keep working', receipt.body)

    def test_subscription_cancelled_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.SUBSCRIPTION_CANCELLED,
            {'subject_id': 'sub-2', 'plan_label': 'Premium'},
        )
        self.assertIsNotNone(receipt)
        self.assertIn('cancelled', receipt.title.lower())

    def test_plan_changed_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.PLAN_CHANGED,
            {
                'subject_id': 'sub-3', 'old_plan_label': 'Free',
                'new_plan_label': 'Premium',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('Premium', receipt.title)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AcademyFoldRenderTests(TestCase):
    def setUp(self) -> None:
        self.user = _user()

    def _dispatch(self, event, context):
        return NotificationDispatcher().dispatch(
            user=self.user, event=event,
            subject_id=context.get('subject_id', ''),
            context=context,
        )

    def test_academy_manager_invited_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.ACADEMY_MANAGER_INVITED,
            {
                'subject_id': 'mgr-invite:1',
                'organization_id': 'o1',
                'organization_name': 'Acme U',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('Acme U', receipt.title)

    def test_academy_enrollment_accepted_renders(self) -> None:
        receipt = self._dispatch(
            NotificationEvent.ACADEMY_ENROLLMENT_ACCEPTED,
            {
                'subject_id': 'enr-accept:1',
                'organization_id': 'o1',
                'organization_name': 'Acme U',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('Welcome', receipt.title)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AuditOnlyDeliveryTests(TestCase):
    def setUp(self) -> None:
        self.user = _user()
        mail.outbox = []

    def test_audit_only_handlers_skip_email_send(self) -> None:
        """Phase 9 fold handlers must not send email — the existing
        direct senders already do that. Re-sending would double-up."""
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.SUBSCRIPTION_CANCELLED,
            subject_id='sub-7',
            context={'plan_label': 'Premium'},
        )
        mail.outbox = []
        result = deliver_notification(str(receipt.id))
        self.assertEqual(result['status'], 'in_app_only')
        self.assertEqual(len(mail.outbox), 0)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryPhase9Tests(TestCase):
    def test_registry_includes_phase9_events(self) -> None:
        from apps.notifications.handlers.registry import registered_events
        events = set(registered_events())
        for slug in (
            'payment_succeeded',
            'payment_failed',
            'payment_failed_reminder',
            'trial_ending',
            'subscription_cancelled',
            'plan_changed',
            'academy_manager_invited',
            'academy_manager_invite_accepted',
            'academy_manager_revoked',
            'academy_enrollment_invited',
            'academy_enrollment_accepted',
            'academy_enrollment_revoked',
        ):
            self.assertIn(slug, events)
