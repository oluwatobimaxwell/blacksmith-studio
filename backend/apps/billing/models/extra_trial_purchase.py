"""`ExtraTrialPurchase` — trials a hiring workspace bought beyond its plan's
for one billing month. Paid once at checkout; unique on the checkout
session, so a replayed webhook records it once."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import PaymentProvider

__all__ = ['ExtraTrialPurchase']


class ExtraTrialPurchase(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.PROTECT, related_name='extra_trial_purchases',
    )
    quantity = models.PositiveIntegerField()
    #: Credits they brought to the month's bundle.
    credits_added = models.PositiveIntegerField()
    amount_paid_cents = models.PositiveIntegerField()
    #: The billing month the trials are for: they don't carry over.
    month_start = models.DateTimeField()
    provider = models.CharField(max_length=20, choices=PaymentProvider.choices)
    provider_checkout_session_id = models.CharField(max_length=255)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['organization', 'month_start'])]
        constraints = [
            models.UniqueConstraint(
                fields=['provider', 'provider_checkout_session_id'], name='unique_extra_trial_purchase_per_session',
            ),
        ]

    def __str__(self) -> str:
        return f'ExtraTrialPurchase({self.organization_id}, {self.quantity})'
