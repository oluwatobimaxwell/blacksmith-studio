"""`DeployEvents` — the one place a deploy's changes are pushed from: how it stands to its project's members, its build
log to whoever has it open."""

from __future__ import annotations

from typing import Any, Iterable

from django.db.models.functions import Length

from apps.realtime_v2 import RealtimeBus

from apps.deployments.models import Deployment

__all__ = ['DeployEvents']


class DeployEvents:
    """Sent once the write commits, so a page that reads again on a message reads what it says."""

    @staticmethod
    def changed(deployment_ids: Iterable[Any]) -> None:
        """Each deploy as an environment's history lists it: it started, moved to another stage, or ended."""
        from apps.deployments.serializers import DeploymentSerializer

        deployments = Deployment.objects.filter(pk__in=list(deployment_ids), environment__isnull=False).defer('log').select_related(
            'environment', 'started_by', 'machine',
        )
        for deployment in deployments:
            RealtimeBus.deploy.publish(deployment.environment.project_id, 'changed', deployment=DeploymentSerializer(deployment).data)

    @staticmethod
    def placed(environment: Any) -> None:
        """A service of the environment started moving to another server, or ended its move."""
        RealtimeBus.placement.publish(environment.project_id, 'moved', environment=str(environment.pk))

    @staticmethod
    def logged(deployment_id: Any, text: str) -> None:
        """`text` added to the end of its build log: where it starts, in characters, and where the log ends now, so a
        reader holding up to `at` adds it, and one behind reads the gap."""
        cursor = Deployment.objects.filter(pk=deployment_id).annotate(length=Length('log')).values_list('length', flat=True).first()
        if cursor is not None:
            RealtimeBus.deploy_log.publish(deployment_id, 'appended', at=cursor - len(text), cursor=cursor, text=text)
