"""`SubscriptionEndSweep` — cancelled subscriptions reaching their end.

A vendor that pushes every change (Stripe) says when a cancelled
subscription ends. One that doesn't (Paystack) has nothing to say: the
subscription was disabled when it was cancelled, and the paid time runs
out quietly. So a subscription set to end, from such a vendor, is read
again once its period is over, which writes it canceled.
"""

from __future__ import annotations

import logging
from datetime import datetime

from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.providers import SubscriptionBilling, available_providers
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService

logger = logging.getLogger(__name__)

__all__ = ['SubscriptionEndSweep']


class SubscriptionEndSweep:
    def due(self, now: datetime | None = None):
        silent = [
            cls.slug for cls in available_providers()
            if SubscriptionBilling.offered_by(cls) and not cls.PUSHES_SUBSCRIPTION_CHANGES
        ]
        return Subscription.objects.filter(
            provider__in=silent, cancel_at_period_end=True,
            status__in=(SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE),
            current_period_end__lte=now or timezone.now(),
        ).exclude(provider_subscription_id='')

    def run(self, now: datetime | None = None) -> list[Subscription]:
        ended: list[Subscription] = []
        sync = SubscriptionSyncService()
        for subscription in self.due(now):
            try:
                refreshed = sync.refresh(subscription)
            except Exception:
                logger.exception('subscription end sweep: could not read subscription %s', subscription.pk)
                continue
            # Ended: canceled, or back on its kind's free plan with nothing left at the vendor.
            if refreshed is not None and (refreshed.status == SubscriptionStatus.CANCELED or not refreshed.provider_subscription_id):
                ended.append(refreshed)
        return ended
