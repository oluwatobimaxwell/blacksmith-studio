"""`StripePaymentProvider.parse_event` + `verify_webhook` behaviour."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

import stripe

from apps.billing.providers.base import SignatureError
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.__tests__._stripe_fixtures import stripe_event


class StripeParseEventTests(SimpleTestCase):
    def setUp(self) -> None:
        self.provider = StripePaymentProvider()

    def test_subscription_created_maps_to_subscription_updated(self) -> None:
        event = self.provider.parse_event(stripe_event('customer_subscription_created'))
        self.assertEqual(event.kind, 'subscription_updated')
        self.assertEqual(event.provider, 'stripe')
        self.assertEqual(event.event_type, 'customer.subscription.created')
        self.assertEqual(event.external_event_id, 'evt_test_sub_created_01')

    def test_checkout_subscription_mode_maps_to_checkout_completed_subscription(self) -> None:
        event = self.provider.parse_event(stripe_event('checkout_session_completed_subscription'))
        self.assertEqual(event.kind, 'checkout_completed_subscription')
        self.assertIsNotNone(event.subject_ref)
        self.assertEqual(event.subject_ref.kind, 'user')

    def test_checkout_payment_mode_maps_to_checkout_completed_credits(self) -> None:
        event = self.provider.parse_event(stripe_event('checkout_session_completed_credits'))
        self.assertEqual(event.kind, 'checkout_completed_credits')

    def test_unknown_event_type_maps_to_unknown(self) -> None:
        event = self.provider.parse_event(stripe_event('unknown_event'))
        self.assertEqual(event.kind, 'unknown')


class StripeVerifyWebhookTests(SimpleTestCase):
    @override_settings(STRIPE_WEBHOOK_SECRET='')
    def test_missing_secret_raises_signature_error(self) -> None:
        with self.assertRaises(SignatureError):
            StripePaymentProvider().verify_webhook(payload=b'{}', headers={})

    @override_settings(STRIPE_WEBHOOK_SECRET='whsec_test')
    def test_invalid_signature_raises_signature_error(self) -> None:
        with mock.patch(
            'stripe.Webhook.construct_event',
            side_effect=stripe.SignatureVerificationError('bad sig', 'sig_header'),
        ):
            with self.assertRaises(SignatureError):
                StripePaymentProvider().verify_webhook(
                    payload=b'{}', headers={'Stripe-Signature': 'sig'},
                )

    @override_settings(STRIPE_WEBHOOK_SECRET='whsec_test')
    def test_valid_signature_returns_parsed_event(self) -> None:
        sample = {'id': 'evt_test', 'type': 'customer.subscription.updated'}
        with mock.patch(
            'stripe.Webhook.construct_event',
            return_value=sample,
        ):
            event = StripePaymentProvider().verify_webhook(
                payload=b'{}', headers={'Stripe-Signature': 'sig'},
            )
        self.assertEqual(event, sample)
