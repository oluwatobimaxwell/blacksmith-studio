"""Trial. Where a new personal workspace starts: a week, no card."""

from apps.billing.plans.pricing import CataloguePlan

__all__ = ['TRIAL']

TRIAL = CataloguePlan(
    slug='trial',
    name='Trial',
    workspace_kind='personal',
    order=0,
    price_usd_cents=0,
    annual_price_usd_cents=0,
    monthly_credits=500,
    is_listed=False,
)
