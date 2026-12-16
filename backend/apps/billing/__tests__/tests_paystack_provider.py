"""Paystack provider — checkout, webhook trust, and what it refuses.

The provider never reaches the network here; `post` / `get` are the
seam. What is being checked is the translation on either side of it,
because that translation is where a payment provider quietly credits
the wrong wallet or charges the wrong amount — and Paystack has two
traps the other two do not: it quotes **kobo** where Flutterwave
quotes naira, and it returns a boolean `status` where a 200 can still
mean refused.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.models import CreditPurchase, CreditWallet
from apps.billing.plans import TOPUP
from apps.billing.providers import CapabilityMissing, SubscriptionBilling
from apps.billing.providers.base import SignatureError
from apps.billing.providers.paystack import (
    PaystackError,
    PaystackPaymentProvider,
)
from apps.billing.services import CheckoutService
from apps.billing.services.purchases.credit_purchase_service import CreditPurchaseService
from apps.billing.__tests__.factories import make_subject

SECRET = {
    'PAYSTACK_SECRET_KEY': 'sk_test_x',
    'NGN_PER_USD': 1400,
}


def signed(body: bytes, key: str = 'sk_test_x') -> str:
    return hmac.new(key.encode(), body, hashlib.sha512).hexdigest()


def webhook_body(reference='blk-cr-abc123', charge_id=778899) -> dict:
    return {
        'event': 'charge.success',
        'data': {
            'id': charge_id,
            'reference': reference,
            'status': 'success',
            'amount': 700_000,
            'currency': 'NGN',
        },
    }


def verified_txn(*, metadata, status='success', currency='NGN') -> dict:
    """What `/transaction/verify` answers. `metadata` is required
    because it carries the org id, which every caller has to set."""
    return {
        'status': True,
        'data': {
            'id': 778899,
            'reference': 'blk-cr-abc123',
            'status': status,
            'amount': 700_000,
            'currency': currency,
            'metadata': metadata,
        },
    }


@override_settings(**SECRET)
class PaystackWebhookVerificationTests(TestCase):
    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()

    def test_should_accept_a_body_signed_with_the_secret_key(self) -> None:
        body = json.dumps(webhook_body()).encode()
        parsed = self.provider.verify_webhook(
            payload=body, headers={'x-paystack-signature': signed(body)},
        )
        self.assertEqual(parsed['event'], 'charge.success')

    def test_should_sign_over_the_bytes_that_arrived(self) -> None:
        """The detail integrations get wrong: the digest covers the raw
        body, so a re-serialized copy with different spacing is a
        different signature and must not verify."""
        arrived = b'{"event": "charge.success",  "data": {"id": 1}}'
        reserialized = json.dumps(json.loads(arrived)).encode()
        self.assertNotEqual(arrived, reserialized)

        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=arrived,
                headers={'x-paystack-signature': signed(reserialized)},
            )

    def test_should_reject_a_signature_from_the_wrong_key(self) -> None:
        body = json.dumps(webhook_body()).encode()
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=body,
                headers={'x-paystack-signature': signed(body, 'sk_test_other')},
            )

    def test_should_reject_a_missing_signature(self) -> None:
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(payload=b'{}', headers={})

    @override_settings(PAYSTACK_SECRET_KEY='')
    def test_should_refuse_every_call_when_switched_off(self) -> None:
        """No key means no verification. Failing closed is the only
        safe reading — the alternative computes a digest with an empty
        key and accepts whoever guessed it."""
        body = b'{}'
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=body, headers={'x-paystack-signature': signed(body, '')},
            )

    def test_should_reject_a_body_that_is_not_json(self) -> None:
        body = b'<html>502</html>'
        with self.assertRaises(SignatureError):
            self.provider.verify_webhook(
                payload=body, headers={'x-paystack-signature': signed(body)},
            )


@override_settings(**SECRET)
class PaystackEventRefTests(TestCase):
    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()

    def test_should_key_the_ledger_on_event_and_charge(self) -> None:
        ref = self.provider.event_ref(webhook_body())
        self.assertEqual(ref.id, 'charge.success:778899')
        self.assertEqual(ref.type, 'charge.success')

    def test_should_give_two_charges_different_keys(self) -> None:
        first = self.provider.event_ref(webhook_body(charge_id=1))
        second = self.provider.event_ref(webhook_body(charge_id=2))
        self.assertNotEqual(first.id, second.id)

    def test_should_separate_two_events_about_one_charge(self) -> None:
        paid = self.provider.event_ref(webhook_body())
        refunded = self.provider.event_ref(
            {**webhook_body(), 'event': 'charge.refunded'},
        )
        self.assertNotEqual(paid.id, refunded.id)


@override_settings(**SECRET)
class PaystackParseEventTests(TestCase):
    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()
        self.subject = make_subject()
        self.org_id = str(self.subject.organization.pk)

    def _parse(self, txn: dict, body: dict | None = None):
        with mock.patch.object(
            PaystackPaymentProvider, 'get', return_value=txn,
        ) as get:
            event = self.provider.parse_event(body or webhook_body())
        return event, get

    def _txn(self, **kwargs) -> dict:
        metadata = kwargs.pop('metadata', None) or {
            'kind': 'credits', 'credits': '1000', 'org_id': self.org_id,
        }
        return verified_txn(metadata=metadata, **kwargs)

    def test_should_re_query_rather_than_trust_the_webhook(self) -> None:
        """A signature proves the message; the API proves the money."""
        _, get = self._parse(self._txn())
        get.assert_called_once_with('/transaction/verify/blk-cr-abc123')

    def test_should_normalize_a_paid_charge_into_a_credit_event(self) -> None:
        event, _ = self._parse(self._txn())

        self.assertEqual(event.kind, 'checkout_completed_credits')
        self.assertEqual(event.provider, 'paystack')
        self.assertEqual(event.subject_ref.kind, 'organization')
        self.assertEqual(event.subject_ref.id, self.org_id)

        obj = event.payload['data']['object']
        self.assertEqual(obj['id'], 'blk-cr-abc123')
        self.assertEqual(obj['metadata']['credits'], '1000')
        self.assertEqual(obj['payment_intent'], '778899')

    def test_should_record_the_usd_price_not_the_kobo_charged(self) -> None:
        """`amount_paid_cents` has no currency column and Stripe fills
        it with USD cents. Writing 700,000 kobo into it would corrupt
        every total computed across providers."""
        event, _ = self._parse(self._txn())
        self.assertEqual(event.payload['data']['object']['amount_total'], 500)

    def test_should_read_metadata_that_came_back_as_a_string(self) -> None:
        """Paystack returns metadata as sent for an object, but a
        transaction started elsewhere can carry a JSON string. Reading
        only the object form would drop the credits on the floor."""
        meta = {'kind': 'credits', 'credits': '1000', 'org_id': self.org_id}
        event, _ = self._parse(self._txn(metadata=json.dumps(meta)))

        self.assertEqual(event.kind, 'checkout_completed_credits')
        self.assertEqual(event.subject_ref.id, self.org_id)

    def test_should_ignore_metadata_it_cannot_read(self) -> None:
        event, _ = self._parse(self._txn(metadata='a note somebody typed'))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_that_did_not_succeed(self) -> None:
        event, _ = self._parse(self._txn(status='failed'))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_in_an_unexpected_currency(self) -> None:
        event, _ = self._parse(self._txn(currency='USD'))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_we_did_not_originate(self) -> None:
        event, _ = self._parse(self._txn(metadata={'note': 'a payment link'}))
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_an_event_we_do_not_handle(self) -> None:
        event, _ = self._parse(
            self._txn(), {**webhook_body(), 'event': 'transfer.success'},
        )
        self.assertEqual(event.kind, 'unknown')

    def test_should_ignore_a_charge_it_cannot_verify(self) -> None:
        with mock.patch.object(
            PaystackPaymentProvider, 'get', side_effect=PaystackError('502'),
        ):
            event = self.provider.parse_event(webhook_body())
        self.assertEqual(event.kind, 'unknown')


@override_settings(**SECRET)
class PaystackCreditSessionTests(TestCase):
    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()
        self.subject = make_subject()

    def _create(self, credits: int = 1000):
        link = {
            'status': True,
            'data': {'authorization_url': 'https://checkout.paystack.com/x'},
        }
        with mock.patch.object(
            PaystackPaymentProvider, 'post', return_value=link,
        ) as post:
            url = self.provider.create_credit_session(
                subject=self.subject,
                credits=credits,
                success_url='https://app.test/billing?checkout=success',
                cancel_url='https://app.test/billing?checkout=cancel',
            )
        path, body = post.call_args[0]
        self.assertEqual(path, '/transaction/initialize')
        return url, body

    def test_should_return_the_hosted_link(self) -> None:
        url, _ = self._create()
        self.assertEqual(url, 'https://checkout.paystack.com/x')

    def test_should_charge_kobo_not_naira(self) -> None:
        """The opposite of Flutterwave, and the most expensive thing in
        this file to get wrong. 1,000 credits at $0.005 is $5; at
        1400/USD that is ₦7,000 — 700,000 kobo. Sending 7000 would
        charge seventy naira."""
        _, body = self._create(1000)
        self.assertEqual(body['amount'], 700_000)
        self.assertEqual(body['currency'], 'NGN')

    def test_should_not_claim_success_on_the_return_leg(self) -> None:
        """Paystack sends a declined card back to the same callback as
        a paid one, carrying only a reference. Handing it the app's
        success URL would congratulate someone whose payment failed."""
        _, body = self._create()
        self.assertEqual(
            body['callback_url'], 'https://app.test/billing?checkout=pending',
        )

    def test_should_carry_the_workspace_and_credits_in_metadata(self) -> None:
        """The only thread tying the charge back to a wallet."""
        _, body = self._create(2000)
        meta = body['metadata']
        self.assertEqual(meta['kind'], 'credits')
        self.assertEqual(meta['org_id'], str(self.subject.organization.pk))
        self.assertEqual(meta['credits'], '2000')

    def test_should_give_every_attempt_its_own_reference(self) -> None:
        _, first = self._create()
        _, second = self._create()
        self.assertNotEqual(first['reference'], second['reference'])

    def test_should_bill_the_workspace_email(self) -> None:
        _, body = self._create()
        self.assertEqual(body['email'], self.subject.organization.billing_email)

    def test_should_raise_when_no_link_comes_back(self) -> None:
        with mock.patch.object(
            PaystackPaymentProvider, 'post',
            return_value={'status': True, 'data': {}},
        ):
            with self.assertRaises(PaystackError):
                self.provider.create_credit_session(
                    subject=self.subject,
                    credits=1000,
                    success_url='https://app.test/done',
                    cancel_url='https://app.test/cancel',
                )


@override_settings(**SECRET, PAYSTACK_SUBSCRIPTIONS_ENABLED=False)
class PaystackUnsupportedSurfaceTests(TestCase):
    """With `PAYSTACK_SUBSCRIPTIONS_ENABLED` off, Paystack sells credits
    only. Asking it for a subscription refuses loudly: a silent no-op
    would leave a workspace believing it had a plan nobody charged for."""

    def test_should_not_be_a_subscription_provider(self) -> None:
        self.assertFalse(SubscriptionBilling.offered_by(PaystackPaymentProvider))

    def test_should_refuse_when_asked_for_subscriptions(self) -> None:
        with self.assertRaises(CapabilityMissing):
            SubscriptionBilling.of(PaystackPaymentProvider())

    @override_settings(DEFAULT_PAYMENT_PROVIDER='paystack')
    def test_should_refuse_a_subscription_checkout(self) -> None:
        with self.assertRaises(CapabilityMissing):
            CheckoutService().create_subscription_session(
                subject=make_subject(), plan_slug='plus', interval='monthly',
                success_url='https://app.test/ok', cancel_url='https://app.test/no',
            )


@override_settings(**SECRET)
class PaystackTransportTests(TestCase):
    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()

    @override_settings(PAYSTACK_SECRET_KEY='')
    def test_should_refuse_to_call_without_a_key(self) -> None:
        with self.assertRaises(PaystackError):
            self.provider.get('/transaction/verify/x')

    def test_should_treat_a_200_with_status_false_as_a_failure(self) -> None:
        """Paystack answers with a boolean where Flutterwave uses the
        string 'success'. Reading only the HTTP status would take a
        refusal for a completed charge."""
        response = mock.Mock(status_code=200)
        response.json.return_value = {
            'status': False, 'message': 'Invalid key',
        }
        with mock.patch('requests.request', return_value=response):
            with self.assertRaises(PaystackError):
                self.provider.get('/transaction/verify/x')

    def test_should_send_the_secret_key_as_a_bearer_token(self) -> None:
        response = mock.Mock(status_code=200)
        response.json.return_value = {'status': True, 'data': {}}
        with mock.patch('requests.request', return_value=response) as request:
            self.provider.get('/transaction/verify/x')

        headers = request.call_args.kwargs['headers']
        self.assertEqual(headers['Authorization'], 'Bearer sk_test_x')
        self.assertEqual(
            request.call_args[0][1],
            'https://api.paystack.co/transaction/verify/x',
        )


class PaystackPricingTests(TestCase):
    """The floor is the other naira provider's, so a buyer choosing
    between them does not find the minimum moves."""

    def test_should_take_a_500_credit_minimum(self) -> None:
        self.assertEqual(PaystackPaymentProvider.min_credits, 500)
        self.assertEqual(
            PaystackPaymentProvider.min_credits * TOPUP.credit_price_usd_micros,
            2_500_000,  # $2.50 in micros
        )


@override_settings(**SECRET)
class PaystackEndToEndCreditTests(TestCase):
    """Webhook → wallet, through the real service. The envelope has to
    satisfy `CreditPurchaseService` or the translation is only correct
    on paper — and it is the piece the two naira providers share, so
    each one has to prove it for itself."""

    def setUp(self) -> None:
        self.provider = PaystackPaymentProvider()
        self.subject = make_subject()

    def _credit(self) -> None:
        txn = verified_txn(metadata={
            'kind': 'credits',
            'credits': '1000',
            'org_id': str(self.subject.organization.pk),
        })
        with mock.patch.object(
            PaystackPaymentProvider, 'get', return_value=txn,
        ):
            event = self.provider.parse_event(webhook_body())
        CreditPurchaseService().credit_wallet_from_event(event)

    def test_should_credit_the_wallet(self) -> None:
        opening = CreditWallet.objects.get_for_subject(
            self.subject,
        ).purchased_balance

        self._credit()

        wallet = CreditWallet.objects.get_for_subject(self.subject)
        self.assertEqual(wallet.purchased_balance, opening + 1000)

        purchase = CreditPurchase.objects.get()
        self.assertEqual(purchase.provider, 'paystack')
        self.assertEqual(purchase.provider_checkout_session_id, 'blk-cr-abc123')
        self.assertEqual(purchase.credits_added, 1000)
        # USD cents, not the 700,000 kobo actually taken.
        self.assertEqual(purchase.amount_paid_cents, 500)

    def test_should_credit_once_when_paystack_retries(self) -> None:
        """Paystack retries for 72 hours until it sees a 200; a replay
        must not double the balance."""
        self._credit()
        self._credit()

        self.assertEqual(CreditPurchase.objects.count(), 1)
