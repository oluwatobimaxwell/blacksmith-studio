"""Team plans, by the developer. Team is for a small team, Team Pro a
larger one; their slugs are kept from Team Plus and Team Max so their
subscribers stay on them."""

from apps.billing.plans.pricing import SeatPricing, SeatTier

__all__ = ['TEAM_PRICING']

TEAM_PRICING = SeatPricing(
    kind='team',
    credits_per_seat=3_000,
    yearly_discount_percent=10,
    tiers=(
        SeatTier('team_plus', 'Team', order=5, seats=6, fee_cents=200),
        SeatTier('team_max', 'Team Pro', order=6, seats=15, fee_cents=175),
    ),
)
