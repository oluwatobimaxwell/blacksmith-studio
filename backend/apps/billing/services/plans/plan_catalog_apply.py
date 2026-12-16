"""`PlanCatalogApply` — bring a database's listed plans in line with the
catalogue in `DefaultPlans`.

New plans are created and changed ones updated, each through
`PlanEditor`, so their prices are published to the vendors the same way
a save in the admin console publishes them. Only the listed catalogue is
applied: trials and staff-assigned plans are left as staff have them.
"""

from __future__ import annotations

from django.db import transaction

from apps.billing.models import Plan
from apps.billing.plans.default_plans import DefaultPlans
from apps.billing.services.plans.plan_change import PlanChange
from apps.billing.services.plans.plan_editor import DETAIL_FIELDS, PlanEditor

__all__ = ['PlanCatalogApply']


class PlanCatalogApply:
    def __init__(self, editor: PlanEditor | None = None) -> None:
        self._editor = editor or PlanEditor()

    def changes(self) -> list[PlanChange]:
        """What applying would do, without doing it."""
        return [change for change, _plan, _data in self._pending() if change.fields]

    @transaction.atomic
    def apply(self) -> list[PlanChange]:
        applied = []
        for change, plan, data in self._pending():
            if change.fields:
                self._editor.save(plan, data)
                applied.append(change)
        return applied

    def _pending(self):
        sizes = DefaultPlans.ensure_sizes()
        for data in DefaultPlans.plan_data(sizes):
            if not data['is_listed']:
                continue
            plan = Plan.objects.prefetch_related('prices').filter(slug=data['slug']).first()
            yield self._change(plan, data), plan, data

    @staticmethod
    def _change(plan: Plan | None, data: dict) -> PlanChange:
        wanted = {name: data[name] for name in DETAIL_FIELDS if name in data}
        wanted.update({
            f"{one.get('kind', 'plan')}/{one['currency']}/{one['interval']}": one['amount_minor'] for one in data['prices']
        })
        if plan is None:
            return PlanChange(slug=data['slug'], action='create', fields={k: (None, v) for k, v in wanted.items()})
        current = {name: getattr(plan, name) for name in DETAIL_FIELDS if name in data}
        current.update({f'{one.kind}/{one.currency}/{one.interval}': one.amount_minor for one in plan.prices.all()})
        differ = {k: (current.get(k), v) for k, v in wanted.items() if current.get(k) != v}
        return PlanChange(slug=data['slug'], action='update', fields=differ)
