"""`ProviderPrice` — a plan price as it exists at one payment vendor.

A price at a vendor is created, never edited: a new amount is a new row
and a new vendor price, and the old row goes inactive. Old rows stay,
because subscriptions made on them keep their vendor price until renewal.

A vendor that cannot put seats on a second line (Paystack) gets one price
per seat count, made on first use: `extra_seats` says how many it holds.
"""

from __future__ import annotations

from django.db import models
from django.db.models import Q

from utils.models import BaseModel

__all__ = ['ProviderPrice']


class ProviderPrice(BaseModel):
    plan_price = models.ForeignKey('billing.PlanPrice', on_delete=models.CASCADE, related_name='provider_prices')
    #: The provider's registry slug.
    provider = models.CharField(max_length=30)
    #: The vendor's id for the price: Stripe `price_…`, Paystack `PLN_…`.
    external_id = models.CharField(max_length=120)
    #: What the vendor price charges per billing interval, in the vendor's
    #: minor units: cents for Stripe, kobo for Paystack.
    amount_minor = models.PositiveIntegerField()
    #: The catalog price it was made from, in the catalog currency's minor
    #: units. Differs from `amount_minor` when the vendor charges another
    #: currency, so a moved exchange rate is told apart from a price change.
    catalog_amount_minor = models.PositiveIntegerField(default=0)
    #: Extra seats included in the amount; 0 for the plan's own price.
    extra_seats = models.PositiveIntegerField(default=0)
    #: New checkouts use the active one; at most one per provider and seat count.
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['plan_price', 'provider', 'extra_seats'], condition=Q(active=True),
                name='billing_providerprice_one_active',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.provider}:{self.external_id}'
