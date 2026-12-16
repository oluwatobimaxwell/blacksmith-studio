"""`ModelMeter` — the gate's count, written down and billed."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.sandboxes.models import ModelCall, ModelGrant
from apps.sandboxes.services.model_gate.usage_tap import BILLED_COUNTS

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['ModelMeter']

logger = logging.getLogger(__name__)

#: How long a call on a finished grant waits before the reconciler bills
#: it. Its run normally settles it the moment it closes the grant, with
#: the run's own account; this is for the calls no run came back for.
UNCLAIMED_AFTER = timedelta(minutes=5)


class ModelMeter:
    async def arecord(self, grant: ModelGrant, usage: dict[str, Any]) -> None:
        """One answer's counts. Never raises: the answer is already on
        its way to the agent, and a meter that will not write must not
        cut it off. Loud instead, because it is money nobody will see."""
        try:
            await ModelCall.objects.acreate(
                grant=grant,
                model=usage.get('model') or '',
                **{name: int(usage.get(name) or 0) for name in BILLED_COUNTS},
            )
        except Exception:
            logger.exception('model gate: could not record a call on grant %s — it will not be billed', grant.pk)

    def settle(self, grant: ModelGrant, *, scope: 'UsageScope | None' = None) -> int:
        """Bill what went through `grant` and has not been billed: one
        settlement per model, as a run always was, under the grant's
        heading. `scope` is the run's own, when the run is the one
        settling; without it the payer is rebuilt from the grant. Answers
        how many calls it billed.

        The calls are claimed, billed and marked in one transaction under a
        lock: the run and the reconciler cannot both bill them, and calls
        whose billing failed are left unbilled for the reconciler to try
        again rather than marked as if paid for."""
        from apps.ai.framework.models import AgentUsage

        with transaction.atomic():
            claimed, totals = self._claim(grant)
            if claimed:
                scope = scope or self._scope_for(grant)
                for entry in totals:
                    AgentUsage().settle(entry, scope, grant.usage_kind)
        return claimed

    def settle_unclaimed(self) -> int:
        """Bill calls nobody billed within `UNCLAIMED_AFTER`, on any grant:
        the worker died, its run is stuck open, or something went on using
        the grant after the run let it go. A session still going is billed
        after each reply; this catches what that missed. Answers how many
        calls it billed."""
        waiting = ModelCall.objects.filter(
            settled_at__isnull=True, created_at__lte=timezone.now() - UNCLAIMED_AFTER,
        )
        grants = (
            ModelGrant.objects
            .filter(pk__in=waiting.values('grant_id'))
            .select_related('sandbox__project', 'user')
        )
        billed = 0
        for grant in grants:
            try:
                billed += self.settle(grant)
            except Exception:
                logger.exception('model gate: could not settle grant %s', grant.pk)
        return billed

    @staticmethod
    def _claim(grant: ModelGrant) -> tuple[int, list[dict[str, Any]]]:
        """Mark the grant's unbilled calls billed, answering how many and
        their totals per model. Rows another settler holds are skipped, not
        waited on."""
        with transaction.atomic():
            claimed = list(
                ModelCall.objects.select_for_update(skip_locked=True)
                .filter(grant=grant, settled_at__isnull=True)
                .values_list('pk', flat=True),
            )
            if not claimed:
                return 0, []
            calls = ModelCall.objects.filter(pk__in=claimed)
            per_model = calls.values('model').annotate(**{f'sum_{name}': Sum(name) for name in BILLED_COUNTS})
            totals = [
                {'model': row['model'], **{name: row[f'sum_{name}'] for name in BILLED_COUNTS}}
                for row in per_model
            ]
            calls.update(settled_at=timezone.now())
        return len(claimed), totals

    @staticmethod
    def _scope_for(grant: ModelGrant) -> 'UsageScope':
        """The grant's payer rebuilt, its rows still linked to the run it was for."""
        from apps.ai.framework.models.usage_scope import UsageScope
        from services.developer.spend import Spend

        return UsageScope(
            user=grant.user, project=grant.sandbox.project,
            on_usage=Spend.linking(grant.task_run_id), task_run_id=grant.task_run_id,
        )
