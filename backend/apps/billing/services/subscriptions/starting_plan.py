"""`StartingPlan`: what a new workspace's subscription starts on."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.mode import is_credit_kind
from apps.billing.models import TrialGrant, TrialSettings
from apps.billing.plans import NO_PLAN_SLUG
from apps.billing.services.subscriptions.free_plan import FreePlan

__all__ = ['StartingPlan']


class StartingPlan:
    @classmethod
    def for_organization(cls, organization) -> dict:
        """The new workspace's trial; else its kind's free plan; else none,
        expired until one is bought. A kind with no trial doesn't use up
        its creator's. A kind that pays only with credits holds no plan and
        is never lapsed: active on none. A credit-mode deployment still
        trials the other kinds, so they keep their plan should it go back
        to plans."""
        if is_credit_kind(organization.kind):
            return cls._active(NO_PLAN_SLUG)
        trial = TrialSettings.for_kind(organization.kind) if TrialSettings.offers_trial(organization.kind) else None
        if trial is not None and cls._grant_trial(organization):
            return cls.trialing(trial.plan.slug, trial.length_days)
        free_slug = FreePlan.slug_for(organization)
        if free_slug:
            return cls._active(free_slug)
        return cls._expired(trial.plan.slug if trial is not None else NO_PLAN_SLUG)

    @staticmethod
    def trialing(plan_slug: str, days: int) -> dict:
        return {
            'plan_slug': plan_slug, 'status': SubscriptionStatus.TRIALING,
            'trial_end': timezone.now() + timedelta(days=days),
        }

    @staticmethod
    def _active(plan_slug: str) -> dict:
        return {'plan_slug': plan_slug, 'status': SubscriptionStatus.ACTIVE, 'trial_end': None, 'expired_at': None}

    @staticmethod
    def _expired(plan_slug: str) -> dict:
        return {
            'plan_slug': plan_slug, 'status': SubscriptionStatus.EXPIRED, 'trial_end': None, 'expired_at': timezone.now(),
        }

    @staticmethod
    def _grant_trial(organization) -> bool:
        """Whether this is the creator's first workspace of its kind, the
        one that gets their trial."""
        _, granted = TrialGrant.objects.get_or_create(
            user=organization.created_by, kind=organization.kind, defaults={'organization': organization},
        )
        return granted
