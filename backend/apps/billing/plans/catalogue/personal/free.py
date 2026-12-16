"""Free. Where a personal workspace lands when its trial or a paid plan
ends: a little AI each month, no previews. Never bought."""

from apps.billing.plans.pricing import CataloguePlan

__all__ = ['PERSONAL_FREE']

PERSONAL_FREE = CataloguePlan(
    slug='personal_free',
    name='Free',
    workspace_kind='personal',
    order=0,
    price_usd_cents=0,
    annual_price_usd_cents=0,
    monthly_credits=250,
    max_live_previews=0,
)
