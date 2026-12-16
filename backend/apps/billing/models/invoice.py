"""`Invoice` — local mirror of a provider-issued invoice.

We keep a copy so listing/searching doesn't round-trip the provider on
every read. `hosted_invoice_url` + `pdf_url` are stable provider-hosted
URLs the FE links out to; the provider is the source of truth for the
actual document.

Keyed on `organization`. `subscription` is the related subscription
when applicable; one-off invoices (rare, but possible for ad-hoc
charges) leave it null.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import InvoiceStatus, PaymentProvider


class Invoice(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.PROTECT,
        related_name='invoices',
    )
    subscription = models.ForeignKey(
        'billing.Subscription',
        on_delete=models.SET_NULL,
        related_name='invoices',
        null=True, blank=True,
    )

    # Provider-issued human number ("INV-1234"). Blank for draft
    # invoices that haven't been finalised yet.
    number = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=20, choices=InvoiceStatus.choices)

    amount_due_cents = models.PositiveIntegerField(default=0)
    amount_paid_cents = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=8)

    # Period the invoice covers. Stripe stamps these on subscription
    # invoices; one-off invoices may leave them null.
    period_start = models.DateTimeField(null=True, blank=True)
    period_end = models.DateTimeField(null=True, blank=True)

    # Provider-hosted URLs the FE deep-links to. The provider is the
    # source of truth for the actual document.
    hosted_invoice_url = models.URLField(blank=True)
    pdf_url = models.URLField(blank=True)

    provider = models.CharField(max_length=20, choices=PaymentProvider.choices)
    provider_invoice_id = models.CharField(max_length=255)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', '-created_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['provider', 'provider_invoice_id'],
                name='unique_invoice_per_provider',
            ),
        ]

    def __str__(self) -> str:
        label = self.number or self.provider_invoice_id
        return f'Invoice({self.organization.slug}, {label}, {self.status})'
