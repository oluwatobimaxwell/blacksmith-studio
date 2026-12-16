"""`CheckoutCompletedCreditsHandler` — registered for the right kind
and delegates to `CreditPurchaseService.credit_wallet_from_event`."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.webhooks.webhook_dispatcher import WebhookDispatcher
from apps.billing.services.webhooks.handlers.checkout_completed_credits_handler import CheckoutCompletedCreditsHandler


class CreditPurchaseHandlerRegistrationTests(SimpleTestCase):
    def test_registered_for_checkout_completed_credits(self) -> None:
        self.assertIsInstance(
            WebhookDispatcher.handler_for('checkout_completed_credits'),
            CheckoutCompletedCreditsHandler,
        )


class CreditPurchaseHandlerDispatchTests(SimpleTestCase):
    def test_handler_calls_credit_wallet_service(self) -> None:
        event = NormalizedEvent(
            provider='stripe',
            external_event_id='evt',
            event_type='checkout.session.completed',
            kind='checkout_completed_credits',
            subject_ref=None,
            payload={},
        )
        with mock.patch(
            'apps.billing.services.webhooks.handlers.checkout_completed_credits_handler.CreditPurchaseService'
        ) as svc_cls:
            CheckoutCompletedCreditsHandler().handle(event)
        svc_cls.return_value.credit_wallet_from_event.assert_called_once_with(event)
