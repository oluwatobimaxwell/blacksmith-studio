"""School trial. Where a new school starts: thirty days, no card, room for a
full class. When it ends the school chooses a paid plan to keep going."""

from apps.billing.plans.pricing import CataloguePlan

__all__ = ['SCHOOL_TRIAL']

SCHOOL_TRIAL = CataloguePlan(
    slug='school_trial',
    name='School trial',
    workspace_kind='school',
    order=0,
    price_usd_cents=0,
    annual_price_usd_cents=0,
    monthly_credits=5_000,
    max_live_previews=25,
    included_seats=25,
    is_listed=False,
)
