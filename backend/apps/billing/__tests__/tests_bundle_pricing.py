"""`BundlePricing`: a plan as a monthly bundle of credits, cheaper than
topping up, and a bundle that is no deal refused."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.billing.plans.pricing import BundlePricing, BundleTier, PricingRuleBroken


def pricing(price_cents: int = 1_400, credits: int = 3_600, discount: int = 5) -> BundlePricing:
    return BundlePricing(
        kind='personal', yearly_discount_percent=15,
        tiers=(BundleTier('plus', 'Plus', order=1, price_cents=price_cents, monthly_credits=credits, topup_discount_percent=discount),),
    )


class BundlePricingTests(SimpleTestCase):
    def test_should_take_the_yearly_discount_off_the_price(self) -> None:
        plan, = pricing().plans()

        self.assertEqual((plan.price_usd_cents, plan.annual_price_usd_cents, plan.monthly_credits), (1_400, 1_190, 3_600))

    def test_should_refuse_cents_in_the_headline(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'whole dollars'):
            pricing(price_cents=1_450, credits=10_000)

    def test_should_refuse_credits_worth_less_than_the_price(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'worth more than its price'):
            pricing(credits=2_000)

    def test_should_refuse_a_top_up_discount_that_beats_the_bundle(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'cheaper than the bundle'):
            pricing(price_cents=1_400, credits=2_900, discount=10)

    def test_should_refuse_a_bundle_under_the_margin_floor(self) -> None:
        with self.assertRaisesMessage(PricingRuleBroken, 'floor'):
            pricing(price_cents=1_400, credits=5_000, discount=0)
