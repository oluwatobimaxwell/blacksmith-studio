"""`WithdrawnPreviews` — previews a workspace may no longer have, for
whatever reason its `PreviewPlan` gives: a trial that ended, a payment
long overdue, a plan without live preview.

From the moment that is seen they are held (asleep, and a visit shows a
paused page instead of waking them), can't be deployed, and are removed
after `TrialSettings.expired_preview_days`. A plan that allows them again
lifts all of it; the next deploy or visit brings a preview back.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta

from django.db.models import Q
from django.utils import timezone

from apps.billing.models import TrialSettings
from apps.organizations.enums import OrganizationKind

from apps.previews.models import PreviewEnvironment
from apps.previews.services.environments.preview_lifecycle import PreviewLifecycle
from apps.previews.services.environments.preview_plan import PreviewPlan
from apps.previews.services.environments.preview_removal import PreviewRemoval

logger = logging.getLogger(__name__)

__all__ = ['WithdrawnPreviews']


class WithdrawnPreviews:
    def __init__(self, lifecycle: PreviewLifecycle | None = None) -> None:
        self._lifecycle = lifecycle

    def sleep(self, organization) -> int:
        """Withdraw the workspace's previews now, rather than at the next
        sync; how many were held."""
        held = 0
        for environment in PreviewEnvironment.objects.filter(
            project__organization=organization, held=False,
        ).select_related('project'):
            try:
                self.align(environment, PreviewPlan.for_project(environment.project))
                held += int(environment.held)
            except Exception:
                logger.warning('previews: could not hold %s', environment.slug, exc_info=True)
        return held

    def align(self, environment: PreviewEnvironment, plan: PreviewPlan) -> bool:
        """Hold a preview the plan no longer allows, and let go of one it
        allows again; whether it is held now."""
        withdrawn = not plan.allowed
        if withdrawn != (environment.withdrawn_at is not None):
            environment.withdrawn_at = timezone.now() if withdrawn else None
            environment.save(update_fields=['withdrawn_at', 'updated_at'])
        if withdrawn != environment.held:
            self._lifecycle_for().hold(environment, withdrawn)
        return environment.held

    def remove_due(self, now: datetime | None = None) -> int:
        """Remove previews withdrawn longer than the trial settings keep
        them; how many went."""
        now = now or timezone.now()
        kept_long_enough = Q()
        for kind, _ in OrganizationKind.choices:
            cutoff = now - timedelta(days=TrialSettings.expired_preview_days_for(kind))
            kept_long_enough |= Q(project__organization__kind=kind, withdrawn_at__lte=cutoff)
        removed = 0
        for environment in PreviewEnvironment.objects.filter(kept_long_enough).select_related('project'):
            try:
                PreviewRemoval().remove(environment.project)
                removed += 1
            except Exception:
                logger.warning('previews: could not remove withdrawn preview %s', environment.slug, exc_info=True)
        return removed

    def _lifecycle_for(self) -> PreviewLifecycle:
        if self._lifecycle is None:
            self._lifecycle = PreviewLifecycle()
        return self._lifecycle
