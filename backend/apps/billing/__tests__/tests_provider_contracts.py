"""Every registered provider, held to the contracts of what it offers."""

from __future__ import annotations

import hashlib
import hmac
import json
import time
from contextlib import ExitStack, contextmanager
from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.providers import CreditCheckout, PriceSync, SubscriptionBilling
from apps.billing.providers.contracts import (
    CreditCheckoutContract,
    PaymentProviderContract,
    PriceSyncContract,
    SubscriptionBillingContract,
)
from apps.billing.providers.fake import FakePaymentProvider
from apps.billing.providers.flutterwave import FlutterwavePaymentProvider
from apps.billing.providers.paystack import PaystackPaymentProvider
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.__tests__._stripe_fixtures import stripe_event
from apps.billing.__tests__._paystack_stub import paystack_price
from apps.billing.__tests__.factories import publish_price

STRIPE_SETTINGS = {'STRIPE_API_KEY': 'sk_test_x', 'STRIPE_WEBHOOK_SECRET': 'whsec_test'}
PAYSTACK_SETTINGS = {'PAYSTACK_SECRET_KEY': 'sk_test_x', 'NGN_PER_USD': 1400}
FLUTTERWAVE_SETTINGS = {
    'FLUTTERWAVE_SECRET_KEY': 'FLWSECK_TEST-x',
    'FLUTTERWAVE_WEBHOOK_SECRET': 'hash-from-dashboard',
    'NGN_PER_USD': 1400,
}


def vendor_json(body: dict) -> mock.Mock:
    response = mock.Mock(status_code=200, ok=True)
    response.json.return_value = body
    return response


@override_settings(**STRIPE_SETTINGS)
class StripeContractTests(
    PaymentProviderContract, CreditCheckoutContract, SubscriptionBillingContract, PriceSyncContract, TestCase,
):
    def make_provider(self):
        return StripePaymentProvider()

    def genuine_webhook(self):
        payload = json.dumps({'id': 'evt_1', 'object': 'event', 'type': 'customer.created', 'data': {'object': {}}})
        stamp = int(time.time())
        digest = hmac.new(b'whsec_test', f'{stamp}.{payload}'.encode(), hashlib.sha256).hexdigest()
        return payload.encode(), {'Stripe-Signature': f't={stamp},v1={digest}'}

    def foreign_event(self):
        return stripe_event('unknown_event')

    @contextmanager
    def vendor_accepts_credit_session(self, url):
        with ExitStack() as stack:
            stack.enter_context(mock.patch('stripe.Customer.create', return_value={'id': 'cus_1'}))
            stack.enter_context(mock.patch('stripe.checkout.Session.create', return_value={'url': url}))
            yield

    @contextmanager
    def vendor_accepts_subscription_session(self, url):
        publish_price('plus', 'month', 'price_plus')
        with self.vendor_accepts_credit_session(url):
            yield

    @contextmanager
    def vendor_creates_price(self, external_id):
        with ExitStack() as stack:
            stack.enter_context(mock.patch('stripe.Product.retrieve', return_value={'id': 'blacksmith-plan-plus'}))
            stack.enter_context(mock.patch('stripe.Price.create', return_value={'id': external_id}))
            yield

    @contextmanager
    def vendor_retires_price(self):
        with mock.patch('stripe.Price.modify') as retired:
            yield retired

    @contextmanager
    def vendor_must_not_be_called(self):
        refuse = mock.Mock(side_effect=AssertionError('Stripe was called'))
        with ExitStack() as stack:
            for target in (
                'stripe.Subscription.retrieve', 'stripe.Subscription.modify', 'stripe.Subscription.cancel',
                'stripe.SubscriptionItem.modify', 'stripe.Invoice.create_preview',
            ):
                stack.enter_context(mock.patch(target, refuse))
            yield


@override_settings(**PAYSTACK_SETTINGS)
class PaystackContractTests(PaymentProviderContract, CreditCheckoutContract, TestCase):
    def make_provider(self):
        return PaystackPaymentProvider()

    def genuine_webhook(self):
        body = json.dumps({'event': 'charge.success', 'data': {'id': 1}}).encode()
        return body, {'x-paystack-signature': hmac.new(b'sk_test_x', body, hashlib.sha512).hexdigest()}

    def foreign_event(self):
        return {'event': 'subscription.create', 'data': {'id': 1}}

    @contextmanager
    def vendor_accepts_credit_session(self, url):
        with mock.patch('requests.request', return_value=vendor_json({'status': True, 'data': {'authorization_url': url}})):
            yield


@override_settings(**PAYSTACK_SETTINGS, PAYSTACK_SUBSCRIPTIONS_ENABLED=True)
class PaystackPlansContractTests(PaymentProviderContract, SubscriptionBillingContract, PriceSyncContract, TestCase):
    make_provider = PaystackContractTests.make_provider
    genuine_webhook = PaystackContractTests.genuine_webhook
    foreign_event = PaystackContractTests.foreign_event

    @contextmanager
    def vendor_accepts_subscription_session(self, url):
        paystack_price('plus', 'PLN_plus')
        with mock.patch('requests.request', return_value=vendor_json({'status': True, 'data': {'authorization_url': url}})):
            yield

    @contextmanager
    def vendor_must_not_be_called(self):
        with mock.patch('requests.request', side_effect=AssertionError('Paystack was called')):
            yield

    @contextmanager
    def vendor_creates_price(self, external_id):
        with mock.patch('requests.request', return_value=vendor_json({'status': True, 'data': {'plan_code': external_id}})):
            yield

    @contextmanager
    def vendor_retires_price(self):
        with mock.patch.object(PaystackPaymentProvider, '_retire_price') as retired:
            yield retired


@override_settings(**FLUTTERWAVE_SETTINGS)
class FlutterwaveContractTests(PaymentProviderContract, CreditCheckoutContract, TestCase):
    def make_provider(self):
        return FlutterwavePaymentProvider()

    def genuine_webhook(self):
        return json.dumps({'event': 'charge.completed', 'data': {'id': 1}}).encode(), {'verif-hash': 'hash-from-dashboard'}

    def foreign_event(self):
        return {'event': 'transfer.completed', 'data': {'id': 1}}

    @contextmanager
    def vendor_accepts_credit_session(self, url):
        with mock.patch('requests.request', return_value=vendor_json({'status': 'success', 'data': {'link': url}})):
            yield


class FakeContractTests(
    PaymentProviderContract, CreditCheckoutContract, SubscriptionBillingContract, PriceSyncContract, TestCase,
):
    def setUp(self) -> None:
        FakePaymentProvider.reset()

    def make_provider(self):
        return FakePaymentProvider()

    def genuine_webhook(self):
        return json.dumps({'id': 'e1', 'type': 'x', 'kind': 'invoice_paid'}).encode(), {'x-fake-signature': 'fake-signature'}

    def foreign_event(self):
        return {'id': 'e2', 'type': 'customer.updated', 'kind': 'unknown'}

    @contextmanager
    def vendor_accepts_credit_session(self, url):
        with mock.patch.object(FakePaymentProvider, '_session', return_value=url):
            yield

    vendor_accepts_subscription_session = vendor_accepts_credit_session

    @contextmanager
    def vendor_must_not_be_called(self):
        with mock.patch.object(FakePaymentProvider, '_record', side_effect=AssertionError('the vendor was called')):
            yield

    @contextmanager
    def vendor_creates_price(self, external_id):
        with mock.patch.object(FakePaymentProvider, '_create_price', return_value=external_id):
            yield

    @contextmanager
    def vendor_retires_price(self):
        with mock.patch.object(FakePaymentProvider, '_retire_price') as retired:
            yield retired


class CapabilityTests(TestCase):
    @override_settings(PAYSTACK_SUBSCRIPTIONS_ENABLED=False)
    def test_should_offer_only_what_each_provider_inherits(self) -> None:
        offered = {
            provider.slug: {cap.LABEL for cap in (CreditCheckout, SubscriptionBilling, PriceSync) if cap.offered_by(provider)}
            for provider in (StripePaymentProvider, PaystackPaymentProvider, FlutterwavePaymentProvider, FakePaymentProvider)
        }

        self.assertEqual(offered, {
            'stripe': {'credit top-ups', 'subscriptions', 'plan price sync'},
            'paystack': {'credit top-ups'},
            'flutterwave': {'credit top-ups'},
            'fake': {'credit top-ups', 'subscriptions', 'plan price sync'},
        })

    @override_settings(PAYSTACK_SUBSCRIPTIONS_ENABLED=True)
    def test_should_offer_paystack_plans_once_switched_on(self) -> None:
        offered = {cap.LABEL for cap in (CreditCheckout, SubscriptionBilling, PriceSync) if cap.offered_by(PaystackPaymentProvider)}

        self.assertEqual(offered, {'credit top-ups', 'subscriptions', 'plan price sync'})
