"""`WebhookDispatcher`: hands a payment event to the handler for its kind."""

from __future__ import annotations

from typing import ClassVar

from apps.billing.providers.base import EventKind, NormalizedEvent
from apps.billing.services.webhooks.handlers.charge_refunded_handler import ChargeRefundedHandler
from apps.billing.services.webhooks.handlers.checkout_completed_credits_handler import CheckoutCompletedCreditsHandler
from apps.billing.services.webhooks.handlers.checkout_completed_extra_trials_handler import (
    CheckoutCompletedExtraTrialsHandler,
)
from apps.billing.services.webhooks.handlers.checkout_completed_subscription_handler import (
    CheckoutCompletedSubscriptionHandler,
)
from apps.billing.services.webhooks.handlers.invoice_paid_handler import InvoicePaidHandler
from apps.billing.services.webhooks.handlers.invoice_payment_failed_handler import InvoicePaymentFailedHandler
from apps.billing.services.webhooks.handlers.noop_handler import NoopHandler
from apps.billing.services.webhooks.handlers.subscription_updated_handler import SubscriptionUpdatedHandler
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['WebhookDispatcher']


class WebhookDispatcher:
    HANDLERS: ClassVar[dict[EventKind, type[WebhookHandler]]] = {
        handler.kind: handler for handler in (
            SubscriptionUpdatedHandler,
            CheckoutCompletedSubscriptionHandler,
            CheckoutCompletedCreditsHandler,
            CheckoutCompletedExtraTrialsHandler,
            InvoicePaidHandler,
            InvoicePaymentFailedHandler,
            ChargeRefundedHandler,
        )
    }

    def dispatch(self, event: NormalizedEvent) -> None:
        self.handler_for(event.kind).handle(event)

    @classmethod
    def handler_for(cls, kind: EventKind) -> WebhookHandler:
        return cls.HANDLERS.get(kind, NoopHandler)()
