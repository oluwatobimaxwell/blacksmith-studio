from __future__ import annotations

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.seats.extra_trials import ExtraTrials
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['CheckoutCompletedExtraTrialsHandler']


class CheckoutCompletedExtraTrialsHandler(WebhookHandler):
    kind = 'checkout_completed_extra_trials'

    def handle(self, event: NormalizedEvent) -> None:
        ExtraTrials().record(event)
