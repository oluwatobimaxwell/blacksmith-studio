"""Hiring plans, by the trial. A team hires in bursts rather than every
month, so the plans are monthly only. Starter is for a small hiring team,
Pro a busy one, Scale many roles at once."""

from apps.billing.plans.pricing import SeatPricing, SeatTier

__all__ = ['HIRING_PRICING']

HIRING_PRICING = SeatPricing(
    kind='hiring',
    credits_per_seat=600,
    tiers=(
        SeatTier('hiring_starter', 'Hiring Starter', order=10, seats=10, fee_cents=100, preview_size='small'),
        SeatTier('hiring_pro', 'Hiring Pro', order=11, seats=50, fee_cents=75),
        SeatTier('hiring_scale', 'Hiring Scale', order=12, seats=100, fee_cents=50),
    ),
)
