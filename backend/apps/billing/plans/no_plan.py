"""`NO_PLAN` — what a workspace has before it buys one.

Only a personal workspace starts on a trial; every other kind starts with
no plan at all, its subscription's `plan_slug` empty. This is what that
empty slug reads as: nothing included, nothing listed, and never stored
as a plan. The workspace's write block (`plan_needed`) is what stops it
making anything; this only keeps every reader of "the plan" answering
"none" rather than failing.
"""

from __future__ import annotations

from apps.billing.plans.definitions import PlanDefinition

__all__ = ['NO_PLAN', 'NO_PLAN_SLUG']

NO_PLAN_SLUG = ''

NO_PLAN = PlanDefinition(
    slug=NO_PLAN_SLUG,
    name='No plan',
    workspace_kind='',
    price_usd_cents=0,
    annual_price_usd_cents=0,
    monthly_credits=0,
    is_listed=False,
    max_live_previews=0,
)
