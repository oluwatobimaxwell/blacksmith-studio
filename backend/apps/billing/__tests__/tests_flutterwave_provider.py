"""Flutterwave provider — checkout, webhook trust, and what it refuses.

The provider never reaches the network in these tests; `_post` / `_get`
are the seam. What is being checked is the translation on either side
of that seam, because that translation is where a payment provider
quietly credits the wrong wallet or the wrong amount.
"""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.models import CreditPurchase, CreditWallet, PaymentProviderEvent
from apps.billing.plans import TOPUP
from apps.billing.providers import CapabilityMissing, SubscriptionBilling, get_provider
from apps.billing.providers.base import SignatureError
from apps.billing.providers.flutterwave import (
    FlutterwaveError,
    FlutterwavePaymentProvider,
)
from apps.billing.services import CheckoutService
from apps.billing.services.purchases.credit_purchase_service import CreditPurchaseService
from apps.billing.__tests__.factories import make_subject

SECRET = {
    'FLUTTERWAVE_SECRET_KEY': 'FLWSECK_TEST-x',
    'FLUTTERWAVE_WEBHOOK_SECRET': 'hash-from-dashboard',
    'NGN_PER_USD': 1400,
}


def webhook_body(charge_id=285959875, status='successful') -> dict:
    return {
        'event': 'charge.completed',
        'data': {
            'id': charge_id,
            'tx_ref': 'blk-cr-abc123',
            'status': status,
            'amount': 7000,
            'currency': 'NGN',
        },
    }


def verified_txn(
    *,
    charge_id=285959875,
    status='successful',
    currency='NGN',
    meta: dict | None = None,
) -> dict:
    return {
        'status': 'success',
        'data': {
            'id': charge_id,
            'tx_ref': 'blk-cr-abc123',
            'status': status,
            'amount': 7000,
            'currency': currency,
            'meta': {
                'kind': 'credits',
                'credits': '1000',
                'org_id': 'set-per-test',
            } if meta is None else meta,
        },
    }


@override_settings(**SECRET)
class FlutterwaveWebhookVerificationTests(TestCase):
    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()

    def test_should_accept_a_matching_verif_hash(self) -> None:
        body = json.dumps(webhook_body()).encode()
        parsed = self.provider.verify_webhook(
            payload=body, headers={'verif-hash': 'hash-from-dashboard'},
        )
        self.assertEqual(parsed['event'], 'charge.completed')

    def test_should_reject_a_wrong_verif_hash(self) -> None:
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=b'{}', headers={'verif-hash': 'not-it'},
            )

    def test_should_reject_a_missing_verif_hash(self) -> None:
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(payload=b'{}', headers={})

    @override_settings(FLUTTERWAVE_WEBHOOK_SECRET='')
    def test_should_refuse_every_call_when_no_hash_is_configured(self) -> None:
        """An unset hash must fail closed. Comparing against `''` would
        accept any caller that omitted the header entirely."""
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(payload=b'{}', headers={})

    def test_should_reject_a_body_that_is_not_json(self) -> None:
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=b'<html>502</html>',
                headers={'verif-hash': 'hash-from-dashboard'},
            )


@override_settings(**SECRET)
class FlutterwaveEventRefTests(TestCase):
    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()

    def test_should_key_the_ledger_on_event_and_charge(self) -> None:
        ref = self.provider.event_ref(webhook_body())
        self.assertEqual(ref.id, 'charge.completed:285959875')
        self.assertEqual(ref.type, 'charge.completed')

    def test_should_give_two_charges_different_keys(self) -> None:
        """The whole point of the seam. Flutterwave sends no event id,
        so a key derived from the top-level payload would be `''` for
        every webhook — one ledger row, and everything after the first
        dropped as an already-processed replay."""
        first = self.provider.event_ref(webhook_body(charge_id=1))
        second = self.provider.event_ref(webhook_body(charge_id=2))
        self.assertNotEqual(first.id, second.id)

    def test_should_separate_two_events_about_one_charge(self) -> None:
        completed = self.provider.event_ref(webhook_body())
        refunded = self.provider.event_ref(
            {**webhook_body(), 'event': 'charge.refunded'},
        )
        self.assertNotEqual(completed.id, refunded.id)


@override_settings(**SECRET)
class FlutterwaveParseEventTests(TestCase):
    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()
        self.subject = make_subject()
        self.org_id = str(self.subject.organization.pk)

    def _parse(self, txn: dict, body: dict | None = None):
        with mock.patch.object(
            FlutterwavePaymentProvider, 'get', return_value=txn,
        ) as get:
            event = self.provider.parse_event(body or webhook_body())
        return event, get

    def _txn(self, **kwargs) -> dict:
        meta = kwargs.pop('meta', None) or {
            'kind': 'credits', 'credits': '1000', 'org_id': self.org_id,
        }
        return verified_txn(meta=meta, **kwargs)

    def test_should_re_query_rather_than_trust_the_webhook(self) -> None:
        """`verif-hash` is a static shared secret — it says who called,
        not what they said. Amount and status have to come from the
        API, so a spoofed body can't mint credits."""
        _, get = self._parse(self._txn())
        get.assert_called_once_with('/transactions/285959875/verify')

    def test_should_normalize_a_paid_charge_into_a_credit_event(self) -> None:
        event, _ = self._parse(self._txn())

        self.assertEqual(event.kind, 'checkout_completed_credits')
        self.assertEqual(event.provider, 'flutterwave')
        self.assertEqual(event.subject_ref.kind, 'organization')
        self.assertEqual(event.subject_ref.id, self.org_id)

        obj = event.payload['data']['object']
        self.assertEqual(obj['id'], 'blk-cr-abc123')
        self.assertEqual(obj['metadata']['credits'], '1000')
        self.assertEqual(obj['payment_intent'], '285959875')

    def test_should_record_the_usd_price_not_the_naira_charged(self) -> None:
        """`amount_paid_cents` has no currency column and Stripe fills
        it with USD cents. Writing 7000 naira into it would corrupt
        every total computed across providers."""
        event, _ = self._parse(self._txn())
        self.assertEqual(event.payload['data']['object']['amount_total'], 500)

    def test_should_ignore_a_charge_that_did_not_succeed(self) -> None:
        event, _ = self._parse(self._txn(status='failed'))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_in_an_unexpected_currency(self) -> None:
        """A charge that came back in a currency we never quote means
        the amount doesn't correspond to any basket we priced."""
        event, _ = self._parse(self._txn(currency='USD'))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_we_did_not_originate(self) -> None:
        event, _ = self._parse(self._txn(meta={'note': 'a hand-made link'}))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_an_event_we_do_not_handle(self) -> None:
        body = {**webhook_body(), 'event': 'transfer.completed'}
        with mock.patch.object(FlutterwavePaymentProvider, 'get') as get:
            event = self.provider.parse_event(body)
        self.assertEqual(event.kind, 'unknown')
        get.assert_not_called()

    def test_should_ignore_a_charge_it_cannot_verify(self) -> None:
        """A verify call that errors must not fall through to crediting
        on the webhook's word."""
        with mock.patch.object(
            FlutterwavePaymentProvider, 'get',
            side_effect=FlutterwaveError('502'),
        ):
            event = self.provider.parse_event(webhook_body())
        self.assertEqual(event.kind, 'unknown')


@override_settings(**SECRET)
class FlutterwaveCreditSessionTests(TestCase):
    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()
        self.subject = make_subject()

    def _create(self, credits: int = 1000):
        link = {'status': 'success', 'data': {'link': 'https://checkout.flutterwave.com/x'}}
        with mock.patch.object(
            FlutterwavePaymentProvider, 'post', return_value=link,
        ) as post:
            url = self.provider.create_credit_session(
                subject=self.subject,
                credits=credits,
                success_url='https://app.test/done',
                cancel_url='https://app.test/cancel',
            )
        path, body = post.call_args[0]
        self.assertEqual(path, '/payments')
        return url, body

    def test_should_return_the_hosted_link(self) -> None:
        url, _ = self._create()
        self.assertEqual(url, 'https://checkout.flutterwave.com/x')

    def test_should_charge_naira_in_major_units(self) -> None:
        """Flutterwave quotes naira, not kobo — the opposite of
        Paystack. 1,000 credits at $0.005 is $5; at 1400/USD that is
        ₦7,000, and sending 700000 would overcharge by a hundredfold.
        """
        _, body = self._create(1000)
        self.assertEqual(body['amount'], '7000')
        self.assertEqual(body['currency'], 'NGN')

    def test_should_send_the_customer_back_to_the_success_url(self) -> None:
        """Flutterwave takes one `redirect_url` for every outcome."""
        _, body = self._create()
        self.assertEqual(body['redirect_url'], 'https://app.test/done')

    def test_should_describe_the_purchase_on_the_hosted_page(self) -> None:
        """A buyer landing on a page they did not navigate to needs to
        recognise what they are paying for."""
        _, body = self._create(7_000)

        self.assertEqual(body['customizations']['title'], '7,000 AI credits')
        self.assertIn(
            self.subject.organization.name,
            body['customizations']['description'],
        )

    def test_should_carry_the_workspace_and_credits_in_meta(self) -> None:
        """The only thread tying the charge back to a wallet."""
        _, body = self._create(2000)
        meta = body['meta']
        self.assertEqual(meta['kind'], 'credits')
        self.assertEqual(meta['org_id'], str(self.subject.organization.pk))
        self.assertEqual(meta['credits'], '2000')

    def test_should_give_every_attempt_its_own_reference(self) -> None:
        """`tx_ref` is the idempotency key the purchase row is unique
        on — a reused one would make a second top-up look like a
        replay of the first and silently drop the credits."""
        _, first = self._create()
        _, second = self._create()
        self.assertNotEqual(first['tx_ref'], second['tx_ref'])

    def test_should_keep_the_reference_within_flutterwaves_limit(self) -> None:
        _, body = self._create()
        self.assertLessEqual(len(body['tx_ref']), 42)

    def test_should_raise_when_no_link_comes_back(self) -> None:
        with mock.patch.object(
            FlutterwavePaymentProvider, 'post',
            return_value={'status': 'success', 'data': {}},
        ), self.assertRaises(FlutterwaveError):
            self.provider.create_credit_session(
                subject=self.subject, credits=1000,
                success_url='https://app.test/done',
                cancel_url='https://app.test/cancel',
            )


@override_settings(**SECRET)
class FlutterwaveUnsupportedSurfaceTests(TestCase):
    """Flutterwave sells credits only here. Asking it for a subscription
    refuses loudly: a silent no-op would leave a workspace believing it
    had a plan nobody charged for."""

    def test_should_not_be_a_subscription_provider(self) -> None:
        self.assertFalse(SubscriptionBilling.offered_by(FlutterwavePaymentProvider))

    def test_should_refuse_when_asked_for_subscriptions(self) -> None:
        with self.assertRaises(CapabilityMissing):
            SubscriptionBilling.of(FlutterwavePaymentProvider())

    @override_settings(DEFAULT_PAYMENT_PROVIDER='flutterwave')
    def test_should_refuse_a_subscription_checkout(self) -> None:
        with self.assertRaises(CapabilityMissing):
            CheckoutService().create_subscription_session(
                subject=make_subject(), plan_slug='plus', interval='monthly',
                success_url='https://app.test/ok', cancel_url='https://app.test/no',
            )


@override_settings(**SECRET)
class FlutterwaveTransportTests(TestCase):
    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()

    @override_settings(FLUTTERWAVE_SECRET_KEY='')
    def test_should_refuse_to_call_without_a_key(self) -> None:
        with self.assertRaises(FlutterwaveError):
            self.provider.get('/transactions/1/verify')

    def test_should_treat_a_200_with_status_error_as_a_failure(self) -> None:
        """Flutterwave answers 200 with `status: "error"`, so the HTTP
        code alone is not the verdict."""
        response = mock.Mock(ok=True, status_code=200)
        response.json.return_value = {'status': 'error', 'message': 'no'}
        with mock.patch('requests.request', return_value=response):
            with self.assertRaises(FlutterwaveError):
                self.provider.get('/transactions/1/verify')

    def test_should_send_the_secret_key_as_a_bearer_token(self) -> None:
        response = mock.Mock(ok=True, status_code=200)
        response.json.return_value = {'status': 'success', 'data': {}}
        with mock.patch('requests.request', return_value=response) as request:
            self.provider.get('/transactions/1/verify')
        _, kwargs = request.call_args
        self.assertEqual(
            kwargs['headers']['Authorization'], 'Bearer FLWSECK_TEST-x',
        )
        self.assertEqual(
            request.call_args[0][1],
            'https://api.flutterwave.com/v3/transactions/1/verify',
        )


@override_settings(**SECRET)
class FlutterwaveEndToEndCreditTests(TestCase):
    """Webhook → wallet, through the real service. The provider's
    envelope has to satisfy `CreditPurchaseService` or the translation
    is only correct on paper."""

    def setUp(self) -> None:
        self.provider = FlutterwavePaymentProvider()
        self.subject = make_subject()

    def _credit(self) -> None:
        txn = verified_txn(meta={
            'kind': 'credits',
            'credits': '1000',
            'org_id': str(self.subject.organization.pk),
        })
        with mock.patch.object(
            FlutterwavePaymentProvider, 'get', return_value=txn,
        ):
            event = self.provider.parse_event(webhook_body())
        CreditPurchaseService().credit_wallet_from_event(event)

    def test_should_credit_the_wallet(self) -> None:
        before = CreditWallet.objects.get_for_subject(self.subject)
        opening = before.purchased_balance

        self._credit()

        wallet = CreditWallet.objects.get_for_subject(self.subject)
        self.assertEqual(wallet.purchased_balance, opening + 1000)

        purchase = CreditPurchase.objects.get()
        self.assertEqual(purchase.provider, 'flutterwave')
        self.assertEqual(purchase.provider_checkout_session_id, 'blk-cr-abc123')
        self.assertEqual(purchase.credits_added, 1000)
        self.assertEqual(purchase.amount_paid_cents, 500)

    def test_should_credit_once_when_flutterwave_retries(self) -> None:
        """Flutterwave retries until it sees a 200; a replay must not
        double the balance."""
        self._credit()
        self._credit()

        wallet = CreditWallet.objects.get_for_subject(self.subject)
        self.assertEqual(wallet.purchased_balance, 1000)
        self.assertEqual(CreditPurchase.objects.count(), 1)


@override_settings(**SECRET)
class FlutterwaveWebhookLedgerTests(TestCase):
    """The regression the `event_ref` seam exists for.

    The view used to key the idempotency ledger on `raw_event['id']`,
    which only Stripe sends. Every Flutterwave webhook would have
    keyed on `''`, so the second one onward would match the first
    row, see `processed_at` set, and return 200 without ever being
    dispatched — credits paid for and never delivered.
    """

    def _post(self, body: dict):
        return self.client.post(
            '/api/webhooks/payment/flutterwave',
            data=json.dumps(body),
            content_type='application/json',
            HTTP_VERIF_HASH='hash-from-dashboard',
        )

    def test_should_dispatch_every_charge_not_just_the_first(self) -> None:
        with mock.patch(
            'apps.billing.views.webhooks.WebhookDispatcher.dispatch',
        ) as dispatch, mock.patch.object(
            FlutterwavePaymentProvider, 'parse_event',
        ):
            self.assertEqual(self._post(webhook_body(charge_id=1)).status_code, 200)
            self.assertEqual(self._post(webhook_body(charge_id=2)).status_code, 200)

        self.assertEqual(dispatch.call_count, 2)
        self.assertEqual(
            sorted(
                PaymentProviderEvent.objects
                .filter(provider='flutterwave')
                .values_list('external_event_id', flat=True),
            ),
            ['charge.completed:1', 'charge.completed:2'],
        )

    def test_should_dispatch_a_retried_charge_only_once(self) -> None:
        with mock.patch(
            'apps.billing.views.webhooks.WebhookDispatcher.dispatch',
        ) as dispatch, mock.patch.object(
            FlutterwavePaymentProvider, 'parse_event',
        ):
            self._post(webhook_body(charge_id=1))
            self._post(webhook_body(charge_id=1))

        self.assertEqual(dispatch.call_count, 1)
        self.assertEqual(
            PaymentProviderEvent.objects.filter(provider='flutterwave').count(), 1,
        )

    def test_should_reject_a_bad_hash_before_writing_a_ledger_row(self) -> None:
        response = self.client.post(
            '/api/webhooks/payment/flutterwave',
            data=json.dumps(webhook_body()),
            content_type='application/json',
            HTTP_VERIF_HASH='wrong',
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(PaymentProviderEvent.objects.exists())


class FlutterwaveRegistrationTests(TestCase):
    def test_should_resolve_from_the_registry(self) -> None:
        provider = get_provider('flutterwave')
        self.assertIsInstance(provider, FlutterwavePaymentProvider)
        self.assertEqual(provider.slug, 'flutterwave')

    def test_should_price_a_topup_the_same_as_stripe_does(self) -> None:
        """Two providers rounding a sub-cent rate their own way is two
        different prices for one basket."""
        from apps.billing.plans import topup_price_usd_cents
        self.assertEqual(
            topup_price_usd_cents(1000),
            TOPUP.min_purchase_usd_cents,
        )
