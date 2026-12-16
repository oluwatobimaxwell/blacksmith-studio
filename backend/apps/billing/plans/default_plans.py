"""`DefaultPlans` — the catalogue written into a database.

Written into an empty plan table after every `migrate`, which also covers
the test runner's flushes (a `TransactionTestCase` empties every table,
and a data migration would never run again). Once a plan exists, staff
own the catalog: nothing here touches a table that has rows. The plans
themselves are `CataloguePlan`s, from each kind's table under `catalogue/`.
"""

from __future__ import annotations

from dataclasses import asdict

from django.db import transaction

from apps.billing.plans.catalogue import CATALOGUE, PREVIEW_SIZES

__all__ = ['DefaultPlans']


class DefaultPlans:
    @classmethod
    def ensure(cls, using: str = 'default') -> bool:
        """Write the defaults if the catalog is empty. True when it did."""
        from apps.billing.models import Plan, PlanPrice

        if Plan.objects.using(using).exists():
            return False
        with transaction.atomic(using=using):
            for data in cls.plan_data(cls.ensure_sizes(using)):
                prices = data.pop('prices')
                plan = Plan.objects.using(using).create(**data)
                PlanPrice.objects.using(using).bulk_create([PlanPrice(plan=plan, **price) for price in prices])
        return True

    @staticmethod
    def ensure_sizes(using: str = 'default') -> dict:
        """Every preview size, by slug, made where one is missing."""
        from apps.billing.models import PreviewSize

        sizes = {}
        for size in PREVIEW_SIZES:
            fields = asdict(size)
            slug = fields.pop('slug')
            sizes[slug] = PreviewSize.objects.using(using).get_or_create(slug=slug, defaults=fields)[0]
        return sizes

    @staticmethod
    def plan_data(sizes: dict) -> list[dict]:
        """Each catalogue plan as `Plan` and `PlanEditor` take it, its
        preview size resolved to the row."""
        return [{**plan.to_dict(), 'preview_size': sizes[plan.preview_size]} for plan in CATALOGUE]
