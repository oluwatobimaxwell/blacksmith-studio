"""Wiring tests — invoice_payment_failed fires dunning;
subscription_updated → canceled fires cancellation email exactly once
per status flip."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.services import BillingSubjectService, SubscriptionSyncService
from apps.billing.services.webhooks.handlers.invoice_payment_failed_handler import InvoicePaymentFailedHandler
from apps.billing.__tests__.factories import make_user, upgrade_subject_to_plan


def _failed_invoice_event(
    *, user_id: str, customer_id: str = 'cus_x', subscription_id: str = 'sub_x',
) -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_inv_failed',
        event_type='invoice.payment_failed',
        kind='invoice_payment_failed',
        subject_ref=None,
        payload={'data': {'object': {
            'id': 'in_failed', 'status': 'open',
            'number': 'INV-002',
            'currency': 'usd',
            'amount_due': 1900, 'amount_paid': 0,
            'customer': customer_id, 'subscription': subscription_id,
            'hosted_invoice_url': 'https://stripe.test/inv',
            'invoice_pdf': '', 'lines': {'data': []},
        }}},
    )


def _sub_payload(*, user_id: str, status: str) -> dict:
    return {
        'id': 'sub_x', 'status': status,
        'current_period_start': 1717718400,
        'current_period_end': 1720310400,
        'cancel_at_period_end': False,
        'trial_end': None,
        'items': {'data': [{'price': {'id': 'price_x'}}]},
        'metadata': {'user_id': user_id, 'plan_slug': 'max'},
    }


def _sub_event(user_id: str, status: str) -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_sub_status',
        event_type='customer.subscription.updated',
        kind='subscription_updated',
        subject_ref=SubjectRef(kind='user', id=user_id),
        payload={'data': {'object': _sub_payload(user_id=user_id, status=status)}},
    )


class InvoicePaymentFailedHandlerWiringTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='due@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_customer_id = 'cus_x'
        sub.provider_subscription_id = 'sub_x'
        sub.save()

    def test_payment_failed_dispatches_dunning_email(self) -> None:
        event = _failed_invoice_event(user_id=str(self.user.pk))
        with mock.patch('apps.billing.tasks.dunning_notice_email.delay') as delay:
            InvoicePaymentFailedHandler().handle(event)
        delay.assert_called_once()
        invoice_id = delay.call_args.args[0]
        self.assertTrue(invoice_id)


class SubscriptionCanceledEmailWiringTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='canceller@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'max')

    def test_flip_to_canceled_dispatches_email(self) -> None:
        event = _sub_event(str(self.user.pk), SubscriptionStatus.CANCELED)
        with mock.patch(
            'apps.billing.tasks.subscription_canceled_email.delay',
        ) as delay:
            SubscriptionSyncService().sync_from_provider_event(event)
        delay.assert_called_once()

    def test_already_canceled_replay_does_not_resend(self) -> None:
        # Pre-existing canceled status; an updated event with the same
        # status should be a no-op for the email side.
        sub = self.subject.subscription
        sub.status = SubscriptionStatus.CANCELED
        sub.save()
        event = _sub_event(str(self.user.pk), SubscriptionStatus.CANCELED)
        with mock.patch(
            'apps.billing.tasks.subscription_canceled_email.delay',
        ) as delay:
            SubscriptionSyncService().sync_from_provider_event(event)
        delay.assert_not_called()

    def test_flip_to_active_does_not_send_canceled_email(self) -> None:
        event = _sub_event(str(self.user.pk), SubscriptionStatus.ACTIVE)
        with mock.patch(
            'apps.billing.tasks.subscription_canceled_email.delay',
        ) as delay:
            SubscriptionSyncService().sync_from_provider_event(event)
        delay.assert_not_called()
