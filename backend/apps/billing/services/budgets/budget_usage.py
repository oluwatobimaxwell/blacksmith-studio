from __future__ import annotations

from dataclasses import dataclass

__all__ = ['BudgetUsage']


@dataclass(frozen=True)
class BudgetUsage:
    """Current-period usage for one budget.

    Two numbers because `all_*` budgets meter each entity separately:
    the sum says how much the workspace spent, the peak says how close
    the closest entity is to being cut off. Only the second one can be
    compared to `limit`."""

    total: int
    peak: int
