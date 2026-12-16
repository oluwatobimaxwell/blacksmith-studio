"""Looking plans up by slug.

Plans are rows (`Plan`), read through `PlanCatalog` so staff edits show at
once. `get_plan` stays the everyday entry point.
"""

from __future__ import annotations

from apps.billing.plans.definitions import PlanDefinition
from apps.billing.plans.plan_catalog import PlanCatalog


def get_plan(slug: str) -> PlanDefinition:
    return PlanCatalog.get(slug)
