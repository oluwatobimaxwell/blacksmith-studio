"""`BundlePricing` — a kind's plans, each a monthly bundle of credits.

A bundle is the cheaper way to buy credits, and that is what it is for:
its credits are worth more than its price, and topping up stays dearer
per credit than the bundle even after the plan's top-up discount.
"""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.plans.pricing.catalogue_plan import CataloguePlan
from apps.billing.plans.topup import credit_price_usd_micros
from apps.billing.plans.pricing.bundle_tier import BundleTier
from apps.billing.plans.pricing.credit_economics import CreditEconomics
from apps.billing.plans.pricing.pricing_rule_broken import PricingRuleBroken
from apps.billing.plans.pricing.rounding import Rounding

__all__ = ['BundlePricing']


@dataclass(frozen=True)
class BundlePricing:
    #: The `OrganizationKind` value of the workspaces it is for.
    kind: str
    tiers: tuple[BundleTier, ...]
    #: Off the monthly price when billed yearly.
    yearly_discount_percent: int = 0

    def __post_init__(self) -> None:
        self.check()

    def plans(self) -> tuple[CataloguePlan, ...]:
        return tuple(self._plan(tier) for tier in self.tiers)

    def check(self) -> None:
        """Refuse a bundle that is no deal against topping up, has cents
        in its headline, or keeps less than the margin floor."""
        for tier in self.tiers:
            if tier.price_cents % 100:
                raise PricingRuleBroken(f'{tier.name}: a bundle costs whole dollars.')
            if CreditEconomics.full_price_cents(tier.monthly_credits) <= tier.price_cents:
                raise PricingRuleBroken(f'{tier.name}: its credits must be worth more than its price.')
            topup_cents = tier.monthly_credits * credit_price_usd_micros(tier.topup_discount_percent) / 10_000
            if topup_cents <= tier.price_cents:
                raise PricingRuleBroken(f'{tier.name}: its top-up discount makes topping up cheaper than the bundle.')
            lowest = Rounding.discounted_cents(tier.price_cents, self.yearly_discount_percent)
            margin = CreditEconomics.floor_margin(lowest, tier.monthly_credits)
            if margin < CreditEconomics.FLOOR_MARGIN:
                raise PricingRuleBroken(
                    f'{tier.name}: keeps {margin:.1%} at worst, under the {CreditEconomics.FLOOR_MARGIN:.0%} floor.'
                )

    def _plan(self, tier: BundleTier) -> CataloguePlan:
        return CataloguePlan(
            slug=tier.slug,
            name=tier.name,
            workspace_kind=self.kind,
            order=tier.order,
            price_usd_cents=tier.price_cents,
            annual_price_usd_cents=Rounding.discounted_cents(tier.price_cents, self.yearly_discount_percent),
            monthly_credits=tier.monthly_credits,
            topup_discount_percent=tier.topup_discount_percent,
            preview_size=tier.preview_size,
            max_live_previews=tier.max_live_previews,
        )
