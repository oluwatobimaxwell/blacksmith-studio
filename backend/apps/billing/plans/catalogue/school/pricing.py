"""School plans, by the learner: Starter for a bootcamp running its first
cohorts, Pro for several cohorts at once, Campus for a big school."""

from apps.billing.plans.pricing import SeatPricing, SeatTier

__all__ = ['SCHOOL_PRICING']

SCHOOL_PRICING = SeatPricing(
    kind='school',
    credits_per_seat=2_000,
    yearly_discount_percent=10,
    tiers=(
        SeatTier('school_starter', 'School Starter', order=7, seats=10, fee_cents=200),
        SeatTier('school_pro', 'School Pro', order=8, seats=50, fee_cents=150),
        SeatTier('school_campus', 'School Campus', order=9, seats=100, fee_cents=125),
    ),
)
