from __future__ import annotations

import logging

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['NoopHandler']

logger = logging.getLogger(__name__)


class NoopHandler(WebhookHandler):
    """For events nothing is done about, such as a card added: the ledger keeps them all the same."""

    kind = 'unknown'

    def handle(self, event: NormalizedEvent) -> None:
        logger.info('webhook %s/%s received (no handler wired)', event.provider, event.kind)
