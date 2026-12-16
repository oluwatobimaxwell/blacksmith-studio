from __future__ import annotations

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.purchases.refund_service import RefundService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['ChargeRefundedHandler']


class ChargeRefundedHandler(WebhookHandler):
    kind = 'charge_refunded'

    def handle(self, event: NormalizedEvent) -> None:
        RefundService().handle(event)
