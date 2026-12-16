"""Hiring Free. Where a new hiring workspace starts: post jobs and run the
pipeline for nothing, with a little AI each month for Claire's interviews.
No work trials or previews; those come with a paid plan."""

from apps.billing.plans.pricing import CataloguePlan

__all__ = ['HIRING_FREE']

HIRING_FREE = CataloguePlan(
    slug='hiring_free',
    name='Hiring Free',
    workspace_kind='hiring',
    order=9,
    price_usd_cents=0,
    annual_price_usd_cents=0,
    monthly_credits=500,
    max_live_previews=0,
    included_seats=0,
)
