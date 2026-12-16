from __future__ import annotations

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.invoices.invoice_sync_service import InvoiceSyncService
from apps.billing.services.seats.extra_trials import ExtraTrials
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService
from apps.billing.services.webhooks.webhook_handler import WebhookHandler

__all__ = ['CheckoutCompletedSubscriptionHandler']


class CheckoutCompletedSubscriptionHandler(WebhookHandler):
    """A paid checkout also pays for the extra seats on it, so their
    credits start whichever of this and the invoice arrives first, and
    records the trials it bought. A vendor that sends no invoice for the
    payment (Paystack) hands one over as `paid_invoice`."""

    kind = 'checkout_completed_subscription'

    def handle(self, event: NormalizedEvent) -> None:
        sync = SubscriptionSyncService()
        subscription = sync.sync_from_provider_event(event)
        session = event.object
        if subscription is None or session.get('payment_status') != 'paid':
            return
        sync.credit_paid_seats(subscription)
        ExtraTrials().record_with_plan(event)
        if session.get('paid_invoice'):
            InvoiceSyncService().upsert(subscription, event.provider, session['paid_invoice'])
