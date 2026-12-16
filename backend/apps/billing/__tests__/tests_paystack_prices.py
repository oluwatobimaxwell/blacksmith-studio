"""Paystack plan prices: dollar catalog prices published in kobo, and
extra seats bundled into the plan's amount."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.models import PlanPrice, ProviderPrice
from apps.billing.providers.paystack import PaystackPaymentProvider
from apps.billing.services import PlanPriceSync, SeatBundlePrices
from apps.billing.__tests__._paystack_stub import SETTINGS, PaystackStub

AVAILABLE = 'apps.billing.services.prices.plan_price_sync.available_providers'


def plan_price(slug: str, kind: str = 'plan', interval: str = 'month') -> PlanPrice:
    return PlanPrice.objects.get(plan__slug=slug, kind=kind, interval=interval, currency='usd')


@override_settings(**SETTINGS)
class PaystackPriceSyncTests(TestCase):
    def setUp(self) -> None:
        patcher = mock.patch(AVAILABLE, return_value=[PaystackPaymentProvider])
        patcher.start()
        self.addCleanup(patcher.stop)
        self.stub = PaystackStub().on('POST', '/plan', {'plan_code': 'PLN_plus'})

    def test_should_publish_a_dollar_price_as_a_kobo_plan(self) -> None:
        with self.stub.serving():
            [row] = PlanPriceSync().sync(plan_price('plus'))

        [body] = self.stub.sent('POST', '/plan')
        self.assertEqual((body['amount'], body['currency'], body['interval']), (1_400 * 1400, 'NGN', 'monthly'))
        self.assertEqual((row.external_id, row.amount_minor, row.catalog_amount_minor), ('PLN_plus', 1_960_000, 1_400))

    def test_should_bill_a_yearly_plan_annually_for_twelve_months(self) -> None:
        with self.stub.serving():
            [row] = PlanPriceSync().sync(plan_price('plus', interval='year'))

        [body] = self.stub.sent('POST', '/plan')
        self.assertEqual(body['interval'], 'annually')
        self.assertEqual(row.catalog_amount_minor, 1_190 * 12)

    def test_should_leave_a_price_alone_at_the_same_rate(self) -> None:
        with self.stub.serving():
            PlanPriceSync().sync(plan_price('plus'))
            self.assertEqual(PlanPriceSync().sync(plan_price('plus')), [])

        self.assertEqual(len(self.stub.sent('POST', '/plan')), 1)

    def test_should_republish_when_the_rate_moves(self) -> None:
        with self.stub.serving():
            PlanPriceSync().sync(plan_price('plus'))
            with override_settings(NGN_PER_USD=1500):
                [row] = PlanPriceSync().sync(plan_price('plus'))

        self.assertEqual(row.amount_minor, 1_400 * 1500)
        self.assertEqual(ProviderPrice.objects.filter(provider='paystack', active=True).count(), 1)

    def test_should_not_publish_a_seat_price_of_its_own(self) -> None:
        with self.stub.serving():
            self.assertEqual(PlanPriceSync().sync(plan_price('school_starter', kind='extra_seat')), [])

        self.assertEqual(self.stub.sent('POST', '/plan'), [])

    @override_settings(PAYSTACK_SUBSCRIPTIONS_ENABLED=False)
    def test_should_publish_nothing_while_plans_are_switched_off(self) -> None:
        with self.stub.serving():
            self.assertEqual(PlanPriceSync().sync(plan_price('plus')), [])


@override_settings(**SETTINGS)
class SeatBundlePricesTests(TestCase):
    def setUp(self) -> None:
        patcher = mock.patch(AVAILABLE, return_value=[PaystackPaymentProvider])
        patcher.start()
        self.addCleanup(patcher.stop)
        self.stub = PaystackStub().on('POST', '/plan', {'plan_code': 'PLN_school'})
        with self.stub.serving():
            PlanPriceSync().sync(plan_price('school_starter'))

    def bundle(self, seats: int = 12) -> ProviderPrice:
        with self.stub.serving():
            return SeatBundlePrices().price_for(
                plan_slug='school_starter', interval='monthly', provider='paystack', extra_seats=seats,
            )

    def test_should_price_the_plan_and_its_seats_as_one_plan(self) -> None:
        self.stub.on('POST', '/plan', {'plan_code': 'PLN_school_12'})

        bundle = self.bundle(12)

        self.assertEqual(bundle.external_id, 'PLN_school_12')
        self.assertEqual(bundle.extra_seats, 12)
        self.assertEqual(bundle.catalog_amount_minor, 12_000 + 12 * 1_200)
        self.assertEqual(self.stub.sent('POST', '/plan')[-1]['amount'], (12_000 + 12 * 1_200) * 1400)

    def test_should_reuse_a_bundle_already_made(self) -> None:
        first = self.bundle()

        self.assertEqual(self.bundle(), first)
        self.assertEqual(len(self.stub.sent('POST', '/plan')), 2)

    def test_should_use_the_plans_own_price_without_seats(self) -> None:
        self.assertEqual(self.bundle(0).extra_seats, 0)

    def test_should_retire_bundles_when_the_seat_price_changes(self) -> None:
        bundle = self.bundle()
        seat = plan_price('school_starter', kind='extra_seat')
        seat.amount_minor = 1_500
        seat.save()

        with self.stub.serving():
            PlanPriceSync().sync(seat)

        bundle.refresh_from_db()
        self.assertFalse(bundle.active)
        self.assertEqual(self.bundle().catalog_amount_minor, 12_000 + 12 * 1_500)
