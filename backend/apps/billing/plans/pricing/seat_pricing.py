"""`SeatPricing` — a kind's plans, priced by the seat.

Each seat brings `credits_per_seat` credits at the full top-up price, and
costs a fee on top: no seat plan sells credits for less than a top-up, and
none takes anything off top-ups. Every figure of every plan follows from
that, the seats and fee of its tier, and the kind's yearly discount.
"""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.defaults import ONE_OFF_SEAT_KINDS
from apps.billing.plans.pricing.catalogue_plan import CataloguePlan
from apps.billing.plans.pricing.credit_economics import CreditEconomics
from apps.billing.plans.pricing.pricing_rule_broken import PricingRuleBroken
from apps.billing.plans.pricing.rounding import Rounding
from apps.billing.plans.pricing.seat_tier import SeatTier

__all__ = ['SeatPricing']


@dataclass(frozen=True)
class SeatPricing:
    #: The `OrganizationKind` value of the workspaces it is for.
    kind: str
    credits_per_seat: int
    tiers: tuple[SeatTier, ...]
    #: Off the monthly price when billed yearly; 0 for monthly only.
    yearly_discount_percent: int = 0

    def __post_init__(self) -> None:
        self.check()

    @property
    def credits_cents(self) -> int:
        """One seat's credits at the full top-up price."""
        return int(CreditEconomics.full_price_cents(self.credits_per_seat))

    def seat_price_cents(self, tier: SeatTier) -> int:
        return self.credits_cents + tier.fee_cents

    def yearly_seat_price_cents(self, tier: SeatTier) -> int:
        """A seat's monthly price when billed yearly; 0 for monthly only."""
        if not self.yearly_discount_percent:
            return 0
        return Rounding.discounted_cents(self.seat_price_cents(tier), self.yearly_discount_percent)

    def plans(self) -> tuple[CataloguePlan, ...]:
        return tuple(self._plan(tier) for tier in self.tiers)

    def check(self) -> None:
        """Refuse a table that sells credits below the top-up price or
        keeps less than the margin floor."""
        if CreditEconomics.full_price_cents(self.credits_per_seat) != self.credits_cents:
            raise PricingRuleBroken(f'{self.kind}: {self.credits_per_seat} credits are not a whole number of cents.')
        for tier in self.tiers:
            if tier.fee_cents <= 0:
                raise PricingRuleBroken(f'{tier.name}: each seat needs a fee on top of its credits.')
            lowest = self._lowest_seat_cents(tier)
            if lowest < self.credits_cents:
                raise PricingRuleBroken(
                    f'{tier.name}: billed yearly, a seat costs {lowest}¢, less than its credits ({self.credits_cents}¢). '
                    'Raise the fee or lower the yearly discount.'
                )
            margin = CreditEconomics.floor_margin(lowest, self.credits_per_seat)
            if margin < CreditEconomics.FLOOR_MARGIN:
                raise PricingRuleBroken(
                    f'{tier.name}: a seat keeps {margin:.1%} at worst, under the {CreditEconomics.FLOOR_MARGIN:.0%} floor.'
                )

    def _lowest_seat_cents(self, tier: SeatTier) -> float:
        if not self.yearly_discount_percent:
            return self.seat_price_cents(tier)
        return self.seat_price_cents(tier) * (100 - self.yearly_discount_percent) / 100

    def _plan(self, tier: SeatTier) -> CataloguePlan:
        seat = self.seat_price_cents(tier)
        price = tier.seats * seat
        # A seat bought once, for the month, has no yearly price.
        one_off = self.kind in ONE_OFF_SEAT_KINDS
        return CataloguePlan(
            slug=tier.slug,
            name=tier.name,
            workspace_kind=self.kind,
            order=tier.order,
            price_usd_cents=price,
            annual_price_usd_cents=Rounding.discounted_cents(price, self.yearly_discount_percent) if self.yearly_discount_percent else 0,
            monthly_credits=tier.seats * self.credits_per_seat,
            topup_discount_percent=0,
            preview_size=tier.preview_size,
            max_live_previews=tier.seats,
            included_seats=tier.seats,
            extra_seat_credits=self.credits_per_seat,
            extra_seat_price_usd_cents=seat,
            annual_extra_seat_price_usd_cents=0 if one_off else self.yearly_seat_price_cents(tier),
        )
