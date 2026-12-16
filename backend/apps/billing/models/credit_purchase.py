"""`CreditPurchase` — record of a freeform AI-credit pack purchase.

Keyed on `organization` (personal orgs cover solo work, team orgs
cover the classroom). Uniqueness on
(provider, provider_checkout_session_id) makes wallet crediting safe
under webhook replay — the `CreditPurchaseService` uses
`get_or_create` keyed on that pair.

There is no `CreditPack` model. Purchases are freeform at or above the
floor of whichever provider takes them — `min_credits` on its class —
with no ceiling; the provider mints a session with ad-hoc `price_data`
(no persistent Stripe Price object).
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import CreditPurchaseStatus, PaymentProvider


class CreditPurchase(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.PROTECT,
        related_name='credit_purchases',
    )

    credits_added = models.PositiveIntegerField()
    amount_paid_cents = models.PositiveIntegerField()

    provider = models.CharField(max_length=20, choices=PaymentProvider.choices)
    provider_checkout_session_id = models.CharField(max_length=255)
    provider_payment_intent_id = models.CharField(max_length=255, blank=True)

    status = models.CharField(
        max_length=20,
        choices=CreditPurchaseStatus.choices,
        default=CreditPurchaseStatus.PENDING,
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', '-created_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['provider', 'provider_checkout_session_id'],
                name='unique_credit_purchase_per_session',
            ),
        ]

    def __str__(self) -> str:
        return (
            f'CreditPurchase({self.organization.slug}, '
            f'{self.credits_added} credits, {self.status})'
        )
