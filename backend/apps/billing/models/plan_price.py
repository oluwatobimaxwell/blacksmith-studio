from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import Currency, PriceInterval, PriceKind

__all__ = ['PlanPrice']


class PlanPrice(BaseModel):
    """A chosen price point in one currency, in minor units (cents, kobo)."""

    plan = models.ForeignKey('billing.Plan', on_delete=models.CASCADE, related_name='prices')
    kind = models.CharField(max_length=12, choices=PriceKind.choices, default=PriceKind.PLAN)
    currency = models.CharField(max_length=3, choices=Currency.choices)
    interval = models.CharField(max_length=10, choices=PriceInterval.choices)
    amount_minor = models.PositiveIntegerField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['plan', 'kind', 'currency', 'interval'], name='billing_planprice_unique'),
        ]

    def __str__(self) -> str:
        return f'{self.plan.slug} {self.kind} {self.currency}/{self.interval}: {self.amount_minor}'
