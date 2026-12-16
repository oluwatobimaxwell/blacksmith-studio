"""`PriceChangeRollout` — a changed plan price reaching existing subscribers.

A subscription keeps the vendor price it signed up on. When that price
is retired by a change, the subscription moves to the new one a week
before it renews, with no proration, so the next invoice is the first
at the new price; the subscriber is emailed as it moves. A moved
subscription is on an active price, so a second run leaves it alone.

A price republished only because the exchange rate moved is not a price
change: its subscribers keep theirs until they change plan.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta

from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.providers import SubscriptionBilling
from apps.billing.services.prices.price_move import PriceMove
from apps.billing.services.prices.seat_bundle_prices import SeatBundlePrices
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService

logger = logging.getLogger(__name__)

__all__ = ['PriceChangeRollout']


class PriceChangeRollout:
    NOTICE = timedelta(days=7)
    BILLED = (SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE)

    def due(self, now: datetime | None = None) -> list[Subscription]:
        """Subscriptions on a retired price that renew within the notice."""
        now = now or timezone.now()
        return list(
            Subscription.objects.select_related('organization', 'provider_price__plan_price__plan')
            .filter(
                provider_price__active=False, status__in=self.BILLED, cancel_at_period_end=False,
                current_period_end__gt=now, current_period_end__lte=now + self.NOTICE,
            ),
        )

    def run(self, now: datetime | None = None) -> list[PriceMove]:
        moved: list[PriceMove] = []
        for subscription in self.due(now):
            try:
                move = self._move(subscription)
            except Exception:
                logger.exception('price rollout: could not move subscription %s', subscription.pk)
                continue
            if move is not None:
                moved.append(move)
                self._tell(move)
        return moved

    def _move(self, subscription: Subscription) -> PriceMove | None:
        old = subscription.provider_price
        bundles = SeatBundlePrices()
        if bundles.catalog_amount(old) == old.catalog_amount_minor:
            # Only the exchange rate moved.
            return None
        new = bundles.successor(old)
        if new is None:
            # The price was taken away rather than changed: nothing to move to.
            logger.warning('price rollout: %s has no active successor to %s', subscription.pk, old)
            return None
        subject = BillingSubjectService().for_organization(subscription.organization)
        SubscriptionBilling.for_slug(old.provider).move_to_price(subject=subject, price_id=new.external_id)
        subscription.provider_price = new
        subscription.save(update_fields=['provider_price', 'updated_at'])
        return PriceMove(subscription=subscription, old=old, new=new)

    @staticmethod
    def _tell(move: PriceMove) -> None:
        from apps.billing.emails import PriceChangeEmail

        try:
            subject = BillingSubjectService().for_organization(move.subscription.organization)
            PriceChangeEmail(subject=subject, old=move.old, new=move.new).send()
        except Exception:
            logger.exception('price rollout: email failed for subscription %s', move.subscription.pk)
