from __future__ import annotations

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.purchases.credit_purchase_service import CreditPurchaseService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['CheckoutCompletedCreditsHandler']


class CheckoutCompletedCreditsHandler(WebhookHandler):
    kind = 'checkout_completed_credits'

    def handle(self, event: NormalizedEvent) -> None:
        CreditPurchaseService().credit_wallet_from_event(event)
