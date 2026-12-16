"""End-to-end webhook view tests — signature, idempotency, dispatch."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.billing.enums import PaymentProviderEventStatus
from apps.billing.models import PaymentProviderEvent
from apps.billing.providers.base import SignatureError
from apps.billing.__tests__._stripe_fixtures import stripe_event


@override_settings(STRIPE_WEBHOOK_SECRET='whsec_test')
class PaymentProviderWebhookViewTests(APITestCase):
    def test_unknown_provider_returns_404(self) -> None:
        response = self.client.post('/api/webhooks/payment/adyen', data=b'{}', content_type='application/json')
        self.assertEqual(response.status_code, 404)

    def test_invalid_signature_returns_400(self) -> None:
        with mock.patch(
            'apps.billing.providers.stripe.StripePaymentProvider.verify_webhook',
            side_effect=SignatureError('bad sig'),
        ):
            response = self.client.post(
                '/api/webhooks/payment/stripe',
                data=b'{}',
                content_type='application/json',
                HTTP_STRIPE_SIGNATURE='sig',
            )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(PaymentProviderEvent.objects.exists())

    def test_valid_event_persists_ledger_and_dispatches(self) -> None:
        event_dict = stripe_event('customer_subscription_created')
        with mock.patch(
            'apps.billing.providers.stripe.StripePaymentProvider.verify_webhook',
            return_value=event_dict,
        ), mock.patch(
            'apps.billing.views.webhooks.WebhookDispatcher.dispatch',
        ) as dispatch:
            response = self.client.post(
                '/api/webhooks/payment/stripe',
                data=b'{}',
                content_type='application/json',
                HTTP_STRIPE_SIGNATURE='sig',
            )

        self.assertEqual(response.status_code, 200)
        dispatch.assert_called_once()

        ledger = PaymentProviderEvent.objects.get()
        self.assertEqual(ledger.provider, 'stripe')
        self.assertEqual(ledger.external_event_id, event_dict['id'])
        self.assertEqual(ledger.event_type, event_dict['type'])
        self.assertEqual(ledger.status, PaymentProviderEventStatus.PROCESSED)
        self.assertIsNotNone(ledger.processed_at)

    def test_replay_does_not_dispatch_twice(self) -> None:
        event_dict = stripe_event('customer_subscription_created')
        with mock.patch(
            'apps.billing.providers.stripe.StripePaymentProvider.verify_webhook',
            return_value=event_dict,
        ), mock.patch(
            'apps.billing.views.webhooks.WebhookDispatcher.dispatch',
        ) as dispatch:
            for _ in range(2):
                self.client.post(
                    '/api/webhooks/payment/stripe',
                    data=b'{}',
                    content_type='application/json',
                    HTTP_STRIPE_SIGNATURE='sig',
                )

        self.assertEqual(dispatch.call_count, 1)
        self.assertEqual(PaymentProviderEvent.objects.count(), 1)

    def test_dispatcher_failure_marks_ledger_failed_and_returns_200(self) -> None:
        event_dict = stripe_event('customer_subscription_created')
        with mock.patch(
            'apps.billing.providers.stripe.StripePaymentProvider.verify_webhook',
            return_value=event_dict,
        ), mock.patch(
            'apps.billing.views.webhooks.WebhookDispatcher.dispatch',
            side_effect=RuntimeError('boom'),
        ):
            response = self.client.post(
                '/api/webhooks/payment/stripe',
                data=b'{}',
                content_type='application/json',
                HTTP_STRIPE_SIGNATURE='sig',
            )

        # We still 200 — provider shouldn't retry on our internal errors.
        # Failed rows wait for `replay_failed_provider_events` (Phase 5).
        self.assertEqual(response.status_code, 200)
        ledger = PaymentProviderEvent.objects.get()
        self.assertEqual(ledger.status, PaymentProviderEventStatus.FAILED)
