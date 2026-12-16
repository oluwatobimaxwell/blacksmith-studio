"""Registered subscription handlers — both delegate to
`SubscriptionSyncService`."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.webhooks.webhook_dispatcher import WebhookDispatcher
from apps.billing.services.webhooks.handlers.checkout_completed_subscription_handler import CheckoutCompletedSubscriptionHandler
from apps.billing.services.webhooks.handlers.subscription_updated_handler import SubscriptionUpdatedHandler


def _event(kind: str) -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt',
        event_type='customer.subscription.updated',
        kind=kind,
        subject_ref=None,
        payload={},
    )


class SubscriptionHandlerRegistrationTests(SimpleTestCase):
    def test_subscription_updated_resolves_to_sub_handler(self) -> None:
        self.assertIsInstance(WebhookDispatcher.handler_for('subscription_updated'), SubscriptionUpdatedHandler)

    def test_checkout_completed_subscription_resolves_to_checkout_handler(self) -> None:
        self.assertIsInstance(
            WebhookDispatcher.handler_for('checkout_completed_subscription'),
            CheckoutCompletedSubscriptionHandler,
        )


class HandlerDispatchTests(SimpleTestCase):
    def test_subscription_updated_handler_calls_sync_service(self) -> None:
        with mock.patch(
            'apps.billing.services.webhooks.handlers.subscription_updated_handler.SubscriptionSyncService'
        ) as svc_cls:
            SubscriptionUpdatedHandler().handle(_event('subscription_updated'))
        svc_cls.return_value.sync_from_provider_event.assert_called_once()

    def test_checkout_handler_calls_sync_service(self) -> None:
        with mock.patch(
            'apps.billing.services.webhooks.handlers.checkout_completed_subscription_handler.SubscriptionSyncService'
        ) as svc_cls:
            CheckoutCompletedSubscriptionHandler().handle(
                _event('checkout_completed_subscription'),
            )
        svc_cls.return_value.sync_from_provider_event.assert_called_once()
