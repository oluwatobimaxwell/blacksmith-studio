from __future__ import annotations

import logging

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.invoices.invoice_sync_service import InvoiceSyncService
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['InvoicePaymentFailedHandler']

logger = logging.getLogger(__name__)


class InvoicePaymentFailedHandler(WebhookHandler):
    """Mirrors the invoice and emails the buyer."""

    kind = 'invoice_payment_failed'

    def handle(self, event: NormalizedEvent) -> None:
        invoice = InvoiceSyncService().sync_from_provider_event(event)
        if invoice is None:
            return
        SubscriptionSyncService().refresh_unless_pushed(invoice.subscription)
        from apps.billing.tasks import dunning_notice_email

        # The invoice is saved, so a broker that is down must not fail the webhook.
        try:
            dunning_notice_email.delay(str(invoice.pk))
        except Exception:
            logger.exception('failed to enqueue dunning_notice_email for invoice=%s', invoice.pk)
