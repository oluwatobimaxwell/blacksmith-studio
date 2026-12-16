"""Paystack subscriptions: the first payment starts the subscription, and
Paystack's events keep the local row in step."""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import NoProviderSubscription
from apps.billing.models import Invoice, Subscription
from apps.billing.providers.paystack import PaystackPaymentProvider
from apps.billing.serializers import SubscriptionSerializer
from apps.billing.services import CheckoutService, CustomerPortalService, SubscriptionEndSweep
from apps.billing.__tests__._paystack_stub import (
    SETTINGS,
    PaystackStub,
    dispatch,
    iso,
    on_paystack,
    paystack_price,
    vendor_subscription,
)
from apps.billing.__tests__.factories import make_subject


@override_settings(**SETTINGS)
class PaystackCheckoutTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        paystack_price('plus', 'PLN_plus')
        self.stub = PaystackStub().on('POST', '/transaction/initialize', {'authorization_url': 'https://checkout.paystack.com/s'})

    def checkout(self) -> str:
        with self.stub.serving():
            return CheckoutService().create_subscription_session(
                subject=self.subject, plan_slug='plus', interval='monthly',
                success_url='https://app.test/billing?checkout=success', cancel_url='https://app.test/billing',
                provider_slug='paystack',
            )

    def test_should_send_the_buyer_to_a_paystack_checkout_for_the_plan_in_kobo(self) -> None:
        url = self.checkout()

        [body] = self.stub.sent('POST', '/transaction/initialize')
        self.assertEqual(url, 'https://checkout.paystack.com/s')
        self.assertEqual((body['amount'], body['currency']), (1_400 * 1400, 'NGN'))
        self.assertEqual(body['metadata']['kind'], 'subscription')
        self.assertEqual(body['metadata']['plan_code'], 'PLN_plus')
        self.assertEqual(body['metadata']['org_id'], str(self.subject.organization.pk))
        self.assertEqual(body['metadata']['usd_cents'], '1400')

    def test_should_take_the_first_payment_by_card_so_it_can_renew(self) -> None:
        self.checkout()

        self.assertEqual(self.stub.sent('POST', '/transaction/initialize')[0]['channels'], ['card'])

    def test_should_not_claim_success_on_the_return_leg(self) -> None:
        self.checkout()

        self.assertTrue(self.stub.sent('POST', '/transaction/initialize')[0]['callback_url'].endswith('checkout=pending'))


@override_settings(**SETTINGS)
class PaystackFirstPaymentTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.price = paystack_price('plus', 'PLN_plus')
        self.stub = (
            PaystackStub()
            .on('GET', '/transaction/verify/', self.verified())
            .on('GET', '/subscription?', [])
            .on('POST', '/subscription', {'subscription_code': 'SUB_1'})
            .on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_plus', next_payment_date=iso(30)))
        )

    def verified(self, **meta) -> dict:
        return {
            'id': 5001, 'reference': 'blk-sub-1', 'status': 'success', 'currency': 'NGN',
            'metadata': {
                'kind': 'subscription', 'org_id': str(self.subject.organization.pk), 'plan_slug': 'plus',
                'plan_code': 'PLN_plus', 'extra_trials': '0', 'usd_cents': '1400',
                'description': 'Plus, first payment', **meta,
            },
            'customer': {'id': 77, 'customer_code': 'CUS_1'},
            'authorization': {'authorization_code': 'AUTH_new', 'reusable': True},
        }

    def paid(self) -> None:
        with self.stub.serving():
            dispatch({'event': 'charge.success', 'data': {'id': 5001, 'reference': 'blk-sub-1'}})

    def test_should_start_the_subscription_on_the_card_just_used(self) -> None:
        self.paid()

        [body] = self.stub.sent('POST', '/subscription')
        self.assertEqual((body['customer'], body['plan'], body['authorization']), ('CUS_1', 'PLN_plus', 'AUTH_new'))

    def test_should_first_charge_the_subscription_a_period_later(self) -> None:
        self.paid()

        start = self.stub.sent('POST', '/subscription')[0]['start_date']
        self.assertAlmostEqual(
            datetime.fromisoformat(start).timestamp(),
            (timezone.now() + timedelta(days=30)).timestamp(), delta=3 * 86_400,
        )

    def test_should_put_the_workspace_on_the_plan_it_paid_for(self) -> None:
        self.paid()

        sub = Subscription.objects.get(organization=self.subject.organization)
        self.assertEqual((sub.provider, sub.provider_subscription_id, sub.plan_slug), ('paystack', 'SUB_1', 'plus'))
        self.assertEqual((sub.status, sub.provider_price), (SubscriptionStatus.ACTIVE, self.price))
        self.assertGreater(sub.current_period_end, timezone.now() + timedelta(days=28))

    def test_should_record_the_first_payment_as_a_paid_invoice(self) -> None:
        self.paid()

        invoice = Invoice.objects.get(provider='paystack', provider_invoice_id='blk-sub-1')
        self.assertEqual((invoice.status, invoice.amount_paid_cents, invoice.currency), ('paid', 1_400, 'usd'))
        self.assertEqual(invoice.organization, self.subject.organization)

    def test_should_not_start_a_second_subscription_when_the_webhook_comes_again(self) -> None:
        self.stub.on('GET', '/subscription?', [vendor_subscription('SUB_1', 'PLN_plus', next_payment_date=iso(30))])

        self.paid()

        self.assertEqual(self.stub.sent('POST', '/subscription'), [])
        self.assertEqual(Subscription.objects.get(organization=self.subject.organization).provider_subscription_id, 'SUB_1')

    def test_should_leave_a_renewal_charge_to_its_invoice(self) -> None:
        event = PaystackPaymentProvider().parse_event(
            {'event': 'charge.success', 'data': {'id': 1, 'reference': 'r', 'plan': {'plan_code': 'PLN_plus'}}},
        )

        self.assertEqual(event.kind, 'unknown')


@override_settings(**SETTINGS)
class PaystackSubscriptionEventTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.sub = on_paystack(self.subject, price=paystack_price('plus', 'PLN_plus'))
        self.stub = PaystackStub()

    def serve(self, **vendor) -> None:
        self.stub.on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_plus', **vendor))

    def test_should_keep_paid_time_when_paystack_disables_a_subscription(self) -> None:
        self.serve(status='cancelled', next_payment_date=None)

        with self.stub.serving():
            dispatch({'event': 'subscription.disable', 'data': {'subscription_code': 'SUB_1', 'status': 'cancelled'}})

        self.sub.refresh_from_db()
        self.assertEqual(self.sub.status, SubscriptionStatus.ACTIVE)
        self.assertTrue(self.sub.cancel_at_period_end)

    def test_should_mark_a_subscription_set_not_to_renew(self) -> None:
        self.serve(status='non-renewing', next_payment_date=iso(20))

        with self.stub.serving():
            dispatch({'event': 'subscription.not_renew', 'data': {'subscription_code': 'SUB_1', 'status': 'non-renewing'}})

        self.sub.refresh_from_db()
        self.assertTrue(self.sub.cancel_at_period_end)

    def test_should_ignore_a_subscription_no_workspace_holds(self) -> None:
        event = PaystackPaymentProvider().parse_event(
            {'event': 'subscription.disable', 'data': {'subscription_code': 'SUB_swapped_away'}},
        )

        self.assertEqual(event.kind, 'unknown')

    def test_should_record_a_paid_renewal_in_dollars_and_move_the_period(self) -> None:
        self.serve(next_payment_date=iso(50))
        invoice = {
            'invoice_code': 'INV_1', 'status': 'success', 'paid': True, 'amount': 1_960_000,
            'subscription': {'subscription_code': 'SUB_1'}, 'customer': {'customer_code': 'CUS_1'},
        }

        with self.stub.serving():
            dispatch({'event': 'invoice.update', 'data': invoice})

        row = Invoice.objects.get(provider='paystack', provider_invoice_id='INV_1')
        self.assertEqual((row.status, row.amount_paid_cents, row.currency), ('paid', 1_400, 'usd'))
        self.sub.refresh_from_db()
        self.assertGreater(self.sub.current_period_end, timezone.now() + timedelta(days=45))

    def test_should_put_a_subscription_in_arrears_when_a_renewal_fails(self) -> None:
        self.serve(status='attention', next_payment_date=iso(0))
        invoice = {'invoice_code': 'INV_2', 'status': 'failed', 'paid': False, 'subscription': {'subscription_code': 'SUB_1'}}

        with self.stub.serving():
            dispatch({'event': 'invoice.payment_failed', 'data': invoice})

        self.sub.refresh_from_db()
        self.assertEqual(self.sub.status, SubscriptionStatus.PAST_DUE)

    def test_should_key_a_failed_and_a_paid_invoice_apart(self) -> None:
        provider = PaystackPaymentProvider()
        failed = provider.event_ref({'event': 'invoice.update', 'data': {'invoice_code': 'INV_1', 'status': 'failed'}})
        paid = provider.event_ref({'event': 'invoice.update', 'data': {'invoice_code': 'INV_1', 'status': 'success'}})

        self.assertNotEqual(failed.id, paid.id)

    def test_should_end_a_cancelled_subscription_once_its_time_runs_out(self) -> None:
        Subscription.objects.filter(pk=self.sub.pk).update(
            cancel_at_period_end=True, current_period_end=timezone.now() - timedelta(hours=1),
        )
        self.serve(status='cancelled', next_payment_date=None)

        with self.stub.serving():
            [ended] = SubscriptionEndSweep().run()

        self.assertEqual((ended.plan_slug, ended.status), ('personal_free', SubscriptionStatus.ACTIVE))


@override_settings(**SETTINGS)
class PaystackLifecycleTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        on_paystack(self.subject, price=paystack_price('plus', 'PLN_plus'))
        self.stub = (
            PaystackStub()
            .on('GET', '/subscription/SUB_1/manage/link', {'link': 'https://paystack.com/manage/x'})
            .on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_plus', next_payment_date=iso(20)))
            .on('POST', '/subscription/disable', {})
        )

    def test_should_disable_the_subscription_with_its_email_token_to_cancel(self) -> None:
        with self.stub.serving():
            CheckoutService().cancel_subscription(subject=self.subject)

        self.assertEqual(self.stub.sent('POST', '/subscription/disable'), [{'code': 'SUB_1', 'token': 'tok-SUB_1'}])

    def test_should_open_paystacks_manage_page_as_the_portal(self) -> None:
        with self.stub.serving():
            url = CustomerPortalService().create_session(self.subject, return_url='https://app.test')

        self.assertEqual(url, 'https://paystack.com/manage/x')

    def test_should_tell_the_app_it_can_neither_end_early_nor_charge_seats_today(self) -> None:
        data = SubscriptionSerializer(Subscription.objects.get(organization=self.subject.organization)).data

        self.assertEqual((data['cancels_now'], data['pays_seats_now']), (False, False))

    @override_settings(STRIPE_API_KEY='sk_test_x')
    def test_should_tell_the_app_stripe_can_do_both(self) -> None:
        Subscription.objects.filter(organization=self.subject.organization).update(provider='stripe')

        data = SubscriptionSerializer(Subscription.objects.get(organization=self.subject.organization)).data

        self.assertEqual((data['cancels_now'], data['pays_seats_now']), (True, True))

    def test_should_refuse_a_portal_without_a_subscription(self) -> None:
        Subscription.objects.filter(organization=self.subject.organization).update(provider_subscription_id='')
        self.subject.subscription.refresh_from_db()

        with self.assertRaises(NoProviderSubscription):
            CustomerPortalService().create_session(self.subject, return_url='https://app.test')


@override_settings(**SETTINGS)
class PaystackWebhookViewTests(TestCase):
    def test_should_take_a_signed_subscription_event_through_the_view(self) -> None:
        subject = make_subject()
        on_paystack(subject, price=paystack_price('plus', 'PLN_plus'))
        stub = PaystackStub().on(
            'GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_plus', status='non-renewing', next_payment_date=iso(9)),
        )
        body = json.dumps({'event': 'subscription.not_renew', 'data': {'subscription_code': 'SUB_1', 'status': 'non-renewing'}}).encode()
        signature = hmac.new(b'sk_test_x', body, hashlib.sha512).hexdigest()

        with stub.serving():
            response = self.client.post(
                '/api/webhooks/payment/paystack', body, content_type='application/json',
                HTTP_X_PAYSTACK_SIGNATURE=signature,
            )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(Subscription.objects.get(organization=subject.organization).cancel_at_period_end)
