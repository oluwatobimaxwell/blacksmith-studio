from __future__ import annotations

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['SubscriptionUpdatedHandler']


class SubscriptionUpdatedHandler(WebhookHandler):
    kind = 'subscription_updated'

    def handle(self, event: NormalizedEvent) -> None:
        SubscriptionSyncService().sync_from_provider_event(event)
