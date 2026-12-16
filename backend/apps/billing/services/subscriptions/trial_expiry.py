"""`TrialExpiry` — a trial that ended without a plan goes to its kind's free
plan, or becomes expired when the kind has none.

Expired keeps the work and stops what the plan gave: its credits and
seats. `QuotaService` refuses AI with `WorkspaceExpired` once the credits
the workspace bought run out. Other apps hear of it
through `workspace_expired` (previews go to sleep). Choosing a plan
ends it: the provider's subscription webhook sets the status it pays for.
"""

from __future__ import annotations

import logging
from datetime import datetime

from django.db.models import Q
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.mode import is_plan_mode
from apps.billing.models import Subscription, TrialSettings
from apps.billing.services.subscriptions.free_plan import FreePlan

logger = logging.getLogger(__name__)

__all__ = ['TrialExpiry']


class TrialExpiry:
    def due(self, now: datetime | None = None):
        """Trials past their end that no paid subscription took over."""
        now = now or timezone.now()
        unpaid_starter = Q(
            plan_slug__in=TrialSettings.trial_plan_slugs(),
            status=SubscriptionStatus.ACTIVE,
        )
        return (
            Subscription.objects.plan_billed().select_related('organization')
            .filter(Q(status=SubscriptionStatus.TRIALING) | unpaid_starter)
            .filter(trial_end__lte=now, provider_subscription_id='')
        )

    def run(self, now: datetime | None = None) -> list[Subscription]:
        if not is_plan_mode():
            return []
        from apps.billing.signals import workspace_expired

        now = now or timezone.now()
        expired: list[Subscription] = []
        for subscription in self.due(now):
            free_slug = FreePlan.slug_for(subscription.organization)
            if free_slug:
                subscription.move_to_free_plan(free_slug)
                subscription.save()
            else:
                subscription.status = SubscriptionStatus.EXPIRED
                subscription.expired_at = now
                subscription.save(update_fields=['status', 'expired_at', 'updated_at'])
            expired.append(subscription)
            try:
                workspace_expired.send(
                    sender=Subscription, organization=subscription.organization, subscription=subscription,
                )
            except Exception:
                logger.exception('trial expiry: a receiver failed for subscription %s', subscription.pk)
        return expired
