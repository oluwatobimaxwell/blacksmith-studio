"""`SeatPricing`: a seat's credits at the full top-up price plus a fee,
every figure worked out from that, and a table that breaks a rule refused."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.billing.plans.pricing import CreditEconomics, PricingRuleBroken, SeatPricing, SeatTier


def pricing(fee_cents: int = 200, *, credits: int = 2_000, yearly: int = 10, kind: str = 'school') -> SeatPricing:
    return SeatPricing(
        kind=kind, credits_per_seat=credits, yearly_discount_percent=yearly,
        tiers=(SeatTier('starter', 'Starter', order=1, seats=10, fee_cents=fee_cents),),
    )


class SeatPricingTests(SimpleTestCase):
    def test_should_price_a_seat_at_its_credits_plus_the_fee(self) -> None:
        plan, = pricing().plans()

        self.assertEqual(
            (plan.extra_seat_price_usd_cents, plan.price_usd_cents, plan.monthly_credits, plan.extra_seat_credits),
            (1_200, 12_000, 20_000, 2_000),
        )

    def test_should_take_the_yearly_discount_off_the_plan_and_its_seats(self) -> None:
        plan, = pricing().plans()

        self.assertEqual((plan.annual_price_usd_cents, plan.annual_extra_seat_price_usd_cents), (10_800, 1_080))

    def test_should_run_a_preview_for_every_seat_and_take_nothing_off_top_ups(self) -> None:
        plan, = pricing().plans()

        self.assertEqual((plan.max_live_previews, plan.topup_discount_percent), (10, 0))

    def test_should_have_no_yearly_price_when_monthly_only(self) -> None:
        plan, = pricing(yearly=0).plans()

        self.assertEqual((plan.annual_price_usd_cents, plan.annual_extra_seat_price_usd_cents), (0, 0))

    def test_should_sell_no_yearly_seat_bought_once(self) -> None:
        plan, = pricing(kind='hiring', credits=600, fee_cents=100).plans()

        self.assertEqual(plan.annual_extra_seat_price_usd_cents, 0)

    def test_should_refuse_a_seat_with_no_fee(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'needs a fee'):
            pricing(fee_cents=0)

    def test_should_refuse_a_yearly_discount_the_fee_does_not_cover(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'less than its credits'):
            pricing(fee_cents=100)

    def test_should_refuse_a_seat_under_the_margin_floor(self) -> None:
        # Credits at the full price keep the floor until voice costs us
        # far more than it does today.
        with mock.patch.object(CreditEconomics, 'VOICE_USD_PER_MINUTE', 0.12):
            with self.assertRaisesMessage(PricingRuleBroken, 'floor'):
                pricing(fee_cents=1, yearly=0)
