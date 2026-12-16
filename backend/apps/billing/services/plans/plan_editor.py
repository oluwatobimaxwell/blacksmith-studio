"""`PlanEditor` — a plan and everything hanging off it, saved as one.

Staff edit a plan whole: its details and its prices. Applied in one
transaction with the vendor prices published inside it, so a vendor that
refuses leaves the plan as it was.
"""

from __future__ import annotations

from django.db import transaction

from apps.billing.enums import PriceKind
from apps.billing.models import Plan, PlanPrice
from apps.billing.services.prices.plan_price_sync import PlanPriceSync

__all__ = ['PlanEditor']

#: Plan fields staff may set directly.
DETAIL_FIELDS = (
    'slug', 'name', 'workspace_kind', 'is_listed', 'order', 'monthly_credits', 'topup_discount_percent',
    'preview_size', 'max_live_previews', 'included_seats', 'extra_seat_credits',
)


class PlanEditor:
    def __init__(self, price_sync: PlanPriceSync | None = None) -> None:
        self._price_sync = price_sync or PlanPriceSync()

    @transaction.atomic
    def save(self, plan: Plan | None, data: dict) -> Plan:
        """Create (`plan` None) or update. `prices` in `data` replace
        what the plan had; left out, they stay as they are."""
        plan = plan or Plan()
        for field in DETAIL_FIELDS:
            if field in data:
                setattr(plan, field, data[field])
        plan.save()
        changed: list[PlanPrice] = []
        if 'prices' in data:
            changed = self._prices(plan, data['prices'])
        for plan_price in changed:
            self._price_sync.sync(plan_price)
        return plan

    @staticmethod
    def _prices(plan: Plan, prices: list[dict]) -> list[PlanPrice]:
        """The prices whose amount changed. One left out drops to zero
        rather than going: its vendor history stays, and the sync
        retires it at the vendor."""
        wanted = {
            (one.get('kind', PriceKind.PLAN), one['currency'], one['interval']): one['amount_minor'] for one in prices
        }
        existing = {(row.kind, row.currency, row.interval): row for row in plan.prices.all()}
        changed: list[PlanPrice] = []
        for key, row in existing.items():
            amount = wanted.get(key, 0)
            if row.amount_minor != amount:
                row.amount_minor = amount
                row.save(update_fields=['amount_minor', 'updated_at'])
                changed.append(row)
        for (kind, currency, interval), amount in wanted.items():
            if (kind, currency, interval) not in existing:
                changed.append(PlanPrice.objects.create(
                    plan=plan, kind=kind, currency=currency, interval=interval, amount_minor=amount,
                ))
        return changed
