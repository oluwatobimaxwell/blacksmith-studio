"""Registered handlers: dispatch reaches the right
service.

Payment-method events (`payment_method_attached` / `_detached`)
deliberately have no concrete handler: we don't mirror card data
locally. Those kinds fall through to `NoopHandler` so the ledger
still records them; the assertion below pins that.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.webhooks.webhook_dispatcher import WebhookDispatcher
from apps.billing.services.webhooks.handlers.charge_refunded_handler import ChargeRefundedHandler
from apps.billing.services.webhooks.handlers.invoice_paid_handler import InvoicePaidHandler
from apps.billing.services.webhooks.handlers.invoice_payment_failed_handler import InvoicePaymentFailedHandler
from apps.billing.services.webhooks.handlers.noop_handler import NoopHandler


def _event(kind: str) -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt', event_type='x',
        kind=kind, subject_ref=None, payload={},
    )


class HandlerRegistrationTests(SimpleTestCase):
    cases = (
        ('invoice_paid', InvoicePaidHandler),
        ('invoice_payment_failed', InvoicePaymentFailedHandler),
        ('charge_refunded', ChargeRefundedHandler),
    )

    def test_every_kind_resolves_to_its_handler(self) -> None:
        for kind, cls in self.cases:
            with self.subTest(kind=kind):
                self.assertIsInstance(WebhookDispatcher.handler_for(kind), cls)

    def test_payment_method_events_fall_through_to_noop(self) -> None:
        for kind in ('payment_method_attached', 'payment_method_detached'):
            with self.subTest(kind=kind):
                self.assertIsInstance(WebhookDispatcher.handler_for(kind), NoopHandler)


class HandlerDispatchTests(SimpleTestCase):
    def test_invoice_paid_calls_invoice_sync_service(self) -> None:
        with mock.patch(
            'apps.billing.services.webhooks.handlers.invoice_paid_handler.InvoiceSyncService',
        ) as svc_cls:
            InvoicePaidHandler().handle(_event('invoice_paid'))
        svc_cls.return_value.sync_from_provider_event.assert_called_once()

    def test_should_start_the_seats_credits_once_an_invoice_is_paid(self) -> None:
        paid = mock.Mock(status='paid')
        with mock.patch('apps.billing.services.webhooks.handlers.invoice_paid_handler.InvoiceSyncService') as invoices, \
                mock.patch('apps.billing.services.webhooks.handlers.invoice_paid_handler.SubscriptionSyncService') as subscriptions:
            invoices.return_value.sync_from_provider_event.return_value = paid
            InvoicePaidHandler().handle(_event('invoice_paid'))

        subscriptions.return_value.credit_paid_seats.assert_called_once_with(paid.subscription)

    def test_should_leave_the_seats_credits_while_an_invoice_is_open(self) -> None:
        with mock.patch('apps.billing.services.webhooks.handlers.invoice_paid_handler.InvoiceSyncService') as invoices, \
                mock.patch('apps.billing.services.webhooks.handlers.invoice_paid_handler.SubscriptionSyncService') as subscriptions:
            invoices.return_value.sync_from_provider_event.return_value = mock.Mock(status='open')
            InvoicePaidHandler().handle(_event('invoice_paid'))

        subscriptions.return_value.credit_paid_seats.assert_not_called()

    def test_invoice_payment_failed_also_calls_invoice_sync_service(self) -> None:
        with mock.patch(
            'apps.billing.services.webhooks.handlers.invoice_payment_failed_handler.InvoiceSyncService',
        ) as svc_cls:
            InvoicePaymentFailedHandler().handle(_event('invoice_payment_failed'))
        svc_cls.return_value.sync_from_provider_event.assert_called_once()

    def test_charge_refunded_calls_refund_service(self) -> None:
        with mock.patch(
            'apps.billing.services.webhooks.handlers.charge_refunded_handler.RefundService',
        ) as svc_cls:
            ChargeRefundedHandler().handle(_event('charge_refunded'))
        svc_cls.return_value.handle.assert_called_once()
