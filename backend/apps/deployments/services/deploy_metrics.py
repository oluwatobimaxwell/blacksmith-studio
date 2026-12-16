"""`DeployMetrics` — the one place deploy figures are worked out, for the project's Delivery tab and each environment's
overview alike."""

from __future__ import annotations

import statistics
from datetime import datetime
from typing import Iterable

from utils.nearest_rank import nearest_rank

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment, Environment
from apps.deployments.services.deploy_figures import DeployFigures

__all__ = ['DeployMetrics']

FINISHED = (DeploymentState.SUCCEEDED, DeploymentState.FAILED)


class DeployMetrics:
    """From every deploy of the window, not a page of them: a long window holds hundreds."""

    @classmethod
    def of(cls, environments: Iterable[Environment], start: datetime, end: datetime) -> DeployFigures:
        environments = list(environments)
        started = list(
            Deployment.objects.filter(environment__in=environments, created_at__gte=start, created_at__lt=end)
            .only('environment_id', 'state', 'created_at', 'finished_at').order_by('created_at')
        )
        finished = [each for each in started if each.state in FINISHED]
        failed = [each for each in finished if each.state == DeploymentState.FAILED]
        go_live = sorted(cls._seconds(each.created_at, each.finished_at) for each in finished if each.state == DeploymentState.SUCCEEDED and each.finished_at)
        restores = sorted(cls._restores(failed))
        days = max(1, (end - start).days)
        return DeployFigures(
            deploys=len(started),
            per_week=round(len(started) / days * 7, 1),
            finished=len(finished),
            failed=len(failed),
            failure_rate=round(len(failed) / len(finished) * 100) if finished else None,
            go_live_median_seconds=cls._median(go_live),
            go_live_p90_seconds=nearest_rank(go_live, 0.9) if go_live else None,
            restore_median_seconds=cls._median(restores),
            restores=len(restores),
            is_down=cls._is_down(environments),
        )

    @classmethod
    def _restores(cls, failed: list[Deployment]) -> list[int]:
        """For each failed deploy, how long until a later one of its environment went live, after the window too."""
        if not failed:
            return []
        good = list(
            Deployment.objects.filter(
                environment_id__in={each.environment_id for each in failed}, state=DeploymentState.SUCCEEDED,
                created_at__gt=failed[0].created_at, finished_at__isnull=False,
            ).only('environment_id', 'created_at', 'finished_at').order_by('created_at')
        )
        waits = []
        for one in failed:
            back = next((each for each in good if each.environment_id == one.environment_id and each.created_at > one.created_at), None)
            if back is not None:
                waits.append(cls._seconds(one.created_at, back.finished_at))
        return waits

    @staticmethod
    def _is_down(environments: list[Environment]) -> bool:
        newest = Deployment.objects.filter(environment__in=environments).exclude(state=DeploymentState.RUNNING).order_by('-created_at')
        return newest.values_list('state', flat=True).first() == DeploymentState.FAILED

    @staticmethod
    def _seconds(start: datetime, end: datetime) -> int:
        return max(0, round((end - start).total_seconds()))

    @staticmethod
    def _median(ordered: list[int]) -> int | None:
        return round(statistics.median(ordered)) if ordered else None
