"""`plan_payload` — a plan as every plan endpoint returns it.

One builder for the in-app plans list and the public pricing page, so a
field added to a plan reaches both. Prices are in the catalog's US
dollars; a display in another currency converts them with the rates
`/api/billing/currencies/` publishes. The top-up rate is the plan's
own: the standard rate less its discount. The trial length is the
workspace kind's (`TrialSettings`).
"""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from apps.billing.models import TrialSettings
from apps.billing.plans.definitions import PlanDefinition
from apps.billing.plans.topup import TOPUP, credit_price_usd_micros

__all__ = ['plan_payload']


def plan_payload(plan: PlanDefinition) -> dict[str, Any]:
    topup_micros = credit_price_usd_micros(plan.topup_discount_percent)
    return {
        'slug': plan.slug,
        'name': plan.name,
        'workspace_kind': plan.workspace_kind,
        'price_usd_cents': plan.price_usd_cents,
        'annual_price_usd_cents': plan.annual_price_usd_cents,
        'monthly_credits': plan.monthly_credits,
        'topup_discount_percent': plan.topup_discount_percent,
        'topup_credit_price_usd_micros': topup_micros,
        'topup_min_purchase_usd_cents': TOPUP.min_purchase_usd_cents,
        # The trial is the workspace kind's, not the plan's.
        'trial_days': TrialSettings.length_for(plan.workspace_kind),
        'preview_size': (
            {**asdict(plan.preview_size), 'summary': plan.preview_size.summary, 'runs': plan.preview_size.runs}
            if plan.preview_size else None
        ),
        'max_live_previews': plan.max_live_previews,
        'included_seats': plan.included_seats,
        'extra_seat_credits': plan.extra_seat_credits,
        'extra_seat_price_usd_cents': plan.extra_seat_price_usd_cents,
        'annual_extra_seat_price_usd_cents': plan.annual_extra_seat_price_usd_cents,
    }
