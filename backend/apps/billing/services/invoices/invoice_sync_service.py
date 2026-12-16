"""`InvoiceSyncService` — sole writer of `Invoice` + `InvoiceLineItem`
rows from provider webhook events.

Idempotent on `(provider, provider_invoice_id)` for the invoice and
`(invoice, provider_line_item_id)` for each line. Subject resolves
via the local `Subscription` row matched by
`provider_subscription_id` (fallback: `provider_customer_id`).
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.billing.enums import InvoiceStatus
from apps.billing.models import Invoice, InvoiceLineItem, Subscription
from apps.billing.providers.base import NormalizedEvent
from apps.billing.utils import from_timestamp

logger = logging.getLogger(__name__)


class InvoiceSyncService:
    @transaction.atomic
    def sync_from_provider_event(self, event: NormalizedEvent) -> Invoice | None:
        payload = event.object
        invoice_id = payload.get('id') or ''
        if not invoice_id:
            return None

        local_sub = self._lookup_subscription(event.provider, payload)
        if local_sub is None:
            logger.warning(
                'Invoice %s/%s: no local subscription matched; skipping.',
                event.provider, invoice_id,
            )
            return None
        return self.upsert(local_sub, event.provider, payload)

    @transaction.atomic
    def upsert(self, local_sub: Subscription, provider: str, payload: dict) -> Invoice:
        """Write one invoice, in the canonical shape, against a subscription
        already known: for a payment that started or changed it, before a
        lookup by its vendor id could find it."""
        invoice, _ = Invoice.objects.update_or_create(
            provider=provider,
            provider_invoice_id=payload['id'],
            defaults={
                'organization': local_sub.organization,
                'subscription': local_sub,
                'number': payload.get('number') or '',
                'status': self._status_from(payload),
                'amount_due_cents': int(payload.get('amount_due') or 0),
                'amount_paid_cents': int(payload.get('amount_paid') or 0),
                'currency': (payload.get('currency') or '').lower(),
                'period_start': from_timestamp(payload.get('period_start')),
                'period_end': from_timestamp(payload.get('period_end')),
                'hosted_invoice_url': payload.get('hosted_invoice_url') or '',
                'pdf_url': payload.get('invoice_pdf') or '',
            },
        )
        self._sync_line_items(invoice, payload)
        return invoice

    @staticmethod
    def _lookup_subscription(provider: str, payload: dict) -> Subscription | None:
        # Under `parent` on the API version we pin; top level before it.
        details = (payload.get('parent') or {}).get('subscription_details') or {}
        sub_id = details.get('subscription') or payload.get('subscription')
        if sub_id:
            sub = Subscription.objects.filter(
                provider=provider, provider_subscription_id=sub_id,
            ).first()
            if sub is not None:
                return sub
        customer_id = payload.get('customer')
        if customer_id:
            return Subscription.objects.filter(
                provider=provider, provider_customer_id=customer_id,
            ).first()
        return None

    @staticmethod
    def _status_from(payload: dict) -> str:
        raw = payload.get('status') or ''
        return raw if raw in InvoiceStatus.values else InvoiceStatus.OPEN

    @staticmethod
    def _sync_line_items(invoice: Invoice, payload: dict) -> None:
        lines = ((payload.get('lines') or {}).get('data')) or []
        for line in lines:
            line_id = line.get('id') or ''
            if not line_id:
                continue
            InvoiceLineItem.objects.update_or_create(
                invoice=invoice,
                provider_line_item_id=line_id,
                defaults={
                    'description': line.get('description') or '',
                    'amount_cents': int(line.get('amount') or 0),
                    'quantity': int(line.get('quantity') or 1),
                },
            )
