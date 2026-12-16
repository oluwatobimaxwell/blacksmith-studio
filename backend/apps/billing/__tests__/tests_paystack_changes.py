"""Changing a Paystack subscription: plans, prices and seats, each a swap
to a new subscription dated to the next renewal."""

from __future__ import annotations

from datetime import datetime, timezone as dt_timezone

from django.test import SimpleTestCase, TestCase, override_settings

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace

from apps.billing.enums import PayWhen
from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.models import Invoice, Subscription
from apps.billing.providers.paystack.change_charge import ChangeCharge
from apps.billing.services import BillingSubjectService, ExtraSeats, PlanChangeService, PriceChangeRollout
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


class ChangeChargeTests(SimpleTestCase):
    NOW = datetime(2026, 9, 30, tzinfo=dt_timezone.utc)
    END = datetime(2026, 10, 31, tzinfo=dt_timezone.utc)

    def charge(self, old_cents: int, new_cents: int, *, old='month', new='month', end=END) -> int:
        return ChangeCharge.usd_cents(
            old_cents=old_cents, old_interval=old, new_cents=new_cents, new_interval=new, period_end=end, now=self.NOW,
        )

    def test_should_charge_the_difference_for_the_days_left(self) -> None:
        self.assertEqual(self.charge(1_400, 2_900), 1_500)

    def test_should_charge_nothing_for_a_cheaper_plan(self) -> None:
        self.assertEqual(self.charge(2_900, 1_400), 0)

    def test_should_charge_nothing_moving_to_a_cheaper_yearly_rate(self) -> None:
        self.assertEqual(self.charge(1_400, 1_190 * 12, new='year'), 0)

    def test_should_charge_nothing_too_small_for_a_card(self) -> None:
        self.assertEqual(self.charge(1_400, 1_420), 0)

    def test_should_charge_nothing_once_the_period_has_ended(self) -> None:
        self.assertEqual(self.charge(1_400, 2_900, end=self.NOW), 0)


@override_settings(**SETTINGS)
class PaystackPlanChangeTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.plus = paystack_price('plus', 'PLN_plus')
        self.max = paystack_price('max', 'PLN_max')
        self.renews = iso(20)
        self.stub = (
            PaystackStub()
            .on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_plus', next_payment_date=self.renews))
            .on('GET', '/subscription/SUB_2', vendor_subscription('SUB_2', 'PLN_max', next_payment_date=self.renews))
            .on('POST', '/subscription/disable', {})
            .on('POST', '/subscription', {'subscription_code': 'SUB_2'})
            .on('POST', '/transaction/initialize', {'authorization_url': 'https://checkout.paystack.com/chg'})
        )

    def change(self, plan_slug: str = 'max'):
        with self.stub.serving():
            return PlanChangeService().change(
                subject=self.subject, plan_slug=plan_slug, interval='monthly', success_url='https://app.test/billing',
            )

    def row(self) -> Subscription:
        return Subscription.objects.get(organization=self.subject.organization)

    def downgrade_to_plus(self):
        on_paystack(self.subject, price=self.max)
        self.stub.on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_max', next_payment_date=self.renews))
        self.stub.on('GET', '/subscription/SUB_2', vendor_subscription('SUB_2', 'PLN_plus', next_payment_date=self.renews))
        return self.change('plus')

    def test_should_send_a_dearer_plan_to_paystacks_checkout_page(self) -> None:
        on_paystack(self.subject, price=self.plus)

        change = self.change()

        [body] = self.stub.sent('POST', '/transaction/initialize')
        self.assertFalse(change.applied)
        self.assertEqual(change.payment_url, 'https://checkout.paystack.com/chg')
        self.assertEqual(body['metadata']['kind'], 'plan_change')
        self.assertEqual(body['amount'], int(body['metadata']['usd_cents']) * 1400)
        self.assertEqual(body['metadata']['description'], 'Max for the rest of this period')

    def test_should_change_nothing_until_the_checkout_is_paid(self) -> None:
        on_paystack(self.subject, price=self.plus)

        self.change()

        self.assertEqual(self.stub.sent('POST', '/subscription/disable'), [])
        self.assertEqual(self.row().plan_slug, 'plus')

    def test_should_switch_and_record_the_payment_once_the_checkout_is_paid(self) -> None:
        on_paystack(self.subject, price=self.plus)
        self.stub.on('GET', '/transaction/verify/', {
            'id': 9, 'reference': 'blk-chg-1', 'status': 'success', 'currency': 'NGN',
            'metadata': {
                'kind': 'plan_change', 'org_id': str(self.subject.organization.pk), 'plan_slug': 'max',
                'plan_code': 'PLN_max', 'start_date': self.renews, 'replaces': 'SUB_1',
                'usd_cents': '1000', 'description': 'Max for the rest of this period',
            },
            'customer': {'id': 77, 'customer_code': 'CUS_1'},
            'authorization': {'authorization_code': 'AUTH_new', 'reusable': True},
        })

        with self.stub.serving():
            dispatch({'event': 'charge.success', 'data': {'id': 9, 'reference': 'blk-chg-1'}})

        self.assertEqual(self.stub.sent('POST', '/subscription')[0]['authorization'], 'AUTH_new')
        self.assertEqual((self.row().plan_slug, self.row().provider_subscription_id), ('max', 'SUB_2'))
        invoice = Invoice.objects.get(provider='paystack', provider_invoice_id='blk-chg-1')
        self.assertEqual((invoice.status, invoice.amount_paid_cents, invoice.subscription), ('paid', 1_000, self.row()))
        self.assertEqual(invoice.line_items.get().description, 'Max for the rest of this period')

    def test_should_switch_to_a_cheaper_plan_without_charging(self) -> None:
        change = self.downgrade_to_plus()

        self.assertTrue(change.applied)
        self.assertEqual(self.stub.sent('POST', '/transaction/initialize'), [])
        self.assertEqual(self.row().plan_slug, 'plus')

    def test_should_keep_the_renewal_date_when_switching(self) -> None:
        self.downgrade_to_plus()

        self.assertEqual(self.stub.sent('POST', '/subscription')[0]['start_date'], datetime.fromisoformat(self.renews).isoformat())

    def test_should_stop_the_old_subscription_before_starting_the_new(self) -> None:
        self.downgrade_to_plus()

        posts = [path for method, path, _ in self.stub.calls if method == 'POST' and path.startswith('/subscription')]
        self.assertEqual(posts, ['/subscription/disable', '/subscription'])

    def test_should_quote_the_difference_today_and_the_new_price_after(self) -> None:
        on_paystack(self.subject, price=self.plus)

        with self.stub.serving():
            preview = PlanChangeService().preview(subject=self.subject, plan_slug='max', interval='monthly')

        self.assertGreater(preview.prorated_amount_cents, 0)
        self.assertEqual((preview.next_amount_cents, preview.currency), (2_900, 'usd'))

    def test_should_enable_the_old_subscription_again_when_the_new_one_fails(self) -> None:
        from apps.billing.providers.paystack import PaystackError

        on_paystack(self.subject, price=self.max)
        self.stub.on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_max', next_payment_date=self.renews))
        self.stub.on('POST', '/subscription', PaystackError('refused'))
        self.stub.on('POST', '/subscription/enable', {})

        with self.assertRaises(PaystackError):
            self.change('plus')

        self.assertEqual(self.stub.sent('POST', '/subscription/enable'), [{'code': 'SUB_1', 'token': 'tok-SUB_1'}])
        self.assertEqual(self.row().provider_subscription_id, 'SUB_1')


@override_settings(**SETTINGS)
class PaystackPriceRolloutTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_subject()
        self.old = paystack_price('plus', 'PLN_old')
        self.old.active = False
        self.old.save()
        on_paystack(self.subject, price=self.old, days_left=3)

    def test_should_leave_subscribers_alone_when_only_the_rate_moved(self) -> None:
        paystack_price('plus', 'PLN_new_rate')

        self.assertEqual(PriceChangeRollout().run(), [])

    def test_should_move_subscribers_at_renewal_when_the_price_changed(self) -> None:
        self.old.catalog_amount_minor = 1_200
        self.old.save()
        paystack_price('plus', 'PLN_new')
        stub = (
            PaystackStub()
            .on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_old', next_payment_date=iso(3)))
            .on('GET', '/subscription/SUB_2', vendor_subscription('SUB_2', 'PLN_new', next_payment_date=iso(3)))
            .on('POST', '/subscription/disable', {})
            .on('POST', '/subscription', {'subscription_code': 'SUB_2'})
        )

        with stub.serving():
            [move] = PriceChangeRollout().run()

        self.assertEqual(move.new.external_id, 'PLN_new')
        self.assertEqual(stub.sent('POST', '/subscription')[0]['plan'], 'PLN_new')


@override_settings(**SETTINGS)
class PaystackSeatTests(TestCase):
    def setUp(self) -> None:
        self.workspace = make_workspace(OrganizationKind.SCHOOL)
        self.subject = BillingSubjectService().for_organization(self.workspace)
        Subscription.objects.filter(organization=self.workspace).update(plan_slug='school_starter')
        self.subject.subscription.refresh_from_db()
        on_paystack(self.subject, price=paystack_price('school_starter', 'PLN_school'))
        self.stub = (
            PaystackStub()
            .on('POST', '/plan', {'plan_code': 'PLN_school_5'})
            .on('GET', '/subscription/SUB_1', vendor_subscription('SUB_1', 'PLN_school', next_payment_date=iso(20)))
            .on('GET', '/subscription/SUB_2', vendor_subscription('SUB_2', 'PLN_school_5', next_payment_date=iso(20)))
            .on('POST', '/subscription/disable', {})
            .on('POST', '/subscription', {'subscription_code': 'SUB_2'})
        )

    def test_should_add_seats_now_and_charge_them_from_the_next_payment(self) -> None:
        with self.stub.serving():
            change = ExtraSeats().set(self.workspace, 5, PayWhen.NEXT_PAYMENT)

        sub = Subscription.objects.get(organization=self.workspace)
        self.assertTrue(change.applied)
        self.assertEqual((sub.extra_seats, sub.paid_extra_seats), (5, 0))
        self.assertEqual(self.stub.sent('POST', '/subscription')[0]['plan'], 'PLN_school_5')

    def test_should_refuse_to_charge_for_seats_today(self) -> None:
        with self.stub.serving(), self.assertRaises(ExtraSeatsRefused):
            ExtraSeats().set(self.workspace, 5, PayWhen.NOW)

    def test_should_quote_seats_at_nothing_today(self) -> None:
        with self.stub.serving():
            preview = ExtraSeats().preview(self.workspace, 5)

        self.assertEqual((preview.prorated_amount_cents, preview.next_amount_cents), (0, 12_000 + 5 * 1_200))
