"""`CataloguePlan` — one plan as the code ships it.

The database is what the app reads at runtime (`PlanCatalog` turns rows
into `PlanDefinition`s); these are what a database starts with and what
`apply_plan_catalog` brings its listed plans back to. A kind's listed
plans come from its pricing table; its trial is written out in full.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['CataloguePlan']


@dataclass(frozen=True)
class CataloguePlan:
    slug: str
    name: str
    #: The `OrganizationKind` value of the workspaces it is for.
    workspace_kind: str
    #: Position in the catalogue; within a workspace kind, the upgrade path.
    order: int
    price_usd_cents: int
    #: The monthly price when billed yearly.
    annual_price_usd_cents: int
    monthly_credits: int
    #: 0 to 100, taken off the top-up rate.
    topup_discount_percent: int = 0
    #: Slug of a size in `PREVIEW_SIZES`.
    preview_size: str = 'small'
    #: Previews up at once across the workspace; None is unlimited.
    max_live_previews: int | None = 1
    is_listed: bool = True
    #: Learners, developers, or trials a month; None for a plan with no seats.
    included_seats: int | None = None
    extra_seat_credits: int = 0
    extra_seat_price_usd_cents: int = 0
    #: The monthly price of an extra seat when billed yearly.
    annual_extra_seat_price_usd_cents: int = 0

    def to_dict(self) -> dict[str, Any]:
        """The fields `Plan` and `PlanEditor` take, prices included. The
        preview size is its slug; whoever saves resolves it to the row."""
        return {
            'slug': self.slug,
            'name': self.name,
            'workspace_kind': self.workspace_kind,
            'is_listed': self.is_listed,
            'order': self.order,
            'monthly_credits': self.monthly_credits,
            'topup_discount_percent': self.topup_discount_percent,
            'preview_size': self.preview_size,
            'max_live_previews': self.max_live_previews,
            'included_seats': self.included_seats,
            'extra_seat_credits': self.extra_seat_credits,
            'prices': [
                {'kind': 'plan', 'currency': 'usd', 'interval': 'month', 'amount_minor': self.price_usd_cents},
                {'kind': 'plan', 'currency': 'usd', 'interval': 'year', 'amount_minor': self.annual_price_usd_cents},
                *([
                    {'kind': 'extra_seat', 'currency': 'usd', 'interval': 'month', 'amount_minor': self.extra_seat_price_usd_cents},
                    {'kind': 'extra_seat', 'currency': 'usd', 'interval': 'year', 'amount_minor': self.annual_extra_seat_price_usd_cents},
                ] if self.extra_seat_price_usd_cents else []),
            ],
        }
