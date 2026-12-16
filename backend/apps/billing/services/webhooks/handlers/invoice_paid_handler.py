from __future__ import annotations

from apps.billing.enums import InvoiceStatus
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.invoices.invoice_sync_service import InvoiceSyncService
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['InvoicePaidHandler']


class InvoicePaidHandler(WebhookHandler):
    """Mirrors the invoice, and starts the credits of the seats it paid for."""

    kind = 'invoice_paid'

    def handle(self, event: NormalizedEvent) -> None:
        invoice = InvoiceSyncService().sync_from_provider_event(event)
        if invoice is None:
            return
        sync = SubscriptionSyncService()
        sync.refresh_unless_pushed(invoice.subscription)
        if invoice.status == InvoiceStatus.PAID:
            sync.credit_paid_seats(invoice.subscription)
