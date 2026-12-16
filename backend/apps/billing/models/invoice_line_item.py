"""`InvoiceLineItem` — line on an `Invoice`. Mirrors what the provider
shows on the hosted invoice."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel


class InvoiceLineItem(BaseModel):
    invoice = models.ForeignKey(
        'billing.Invoice',
        on_delete=models.CASCADE,
        related_name='line_items',
    )
    description = models.CharField(max_length=500, blank=True)
    amount_cents = models.IntegerField()
    quantity = models.PositiveIntegerField(default=1)

    provider_line_item_id = models.CharField(max_length=255)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['invoice', 'provider_line_item_id'],
                name='unique_line_item_per_invoice',
            ),
        ]

    def __str__(self) -> str:
        return f'LineItem({self.amount_cents}c × {self.quantity}: {self.description[:40]})'
