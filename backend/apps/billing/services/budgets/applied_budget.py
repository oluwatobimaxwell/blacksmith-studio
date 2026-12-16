from __future__ import annotations

from dataclasses import dataclass

from apps.billing.models import CreditBudget

__all__ = ['AppliedBudget']


@dataclass(frozen=True)
class AppliedBudget:
    """A budget resolved for a specific charge, with the usage-row
    discriminator for `all_*` scopes (null for specific/org)."""
    budget: CreditBudget
    member_user_id: int | None
    project_id: object | None
