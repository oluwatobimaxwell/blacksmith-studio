"""`DeploymentSweep` — deploys whose server stopped saying how they went."""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.services.deploy_events import DeployEvents

__all__ = ['DeploymentSweep']

#: Longer than the runner lets Docker Compose take, with room for a reconnect.
SILENT_FOR = timedelta(minutes=45)


class DeploymentSweep:
    @staticmethod
    def sweep() -> int:
        """Failed, every deploy still running past `SILENT_FOR`, or whose server was removed. How many."""
        silent = Deployment.objects.filter(state=DeploymentState.RUNNING).filter(
            Q(created_at__lt=timezone.now() - SILENT_FOR) | Q(machine__isnull=True),
        )
        ids = list(silent.values_list('pk', flat=True))
        swept = Deployment.objects.filter(pk__in=ids, state=DeploymentState.RUNNING).update(
            state=DeploymentState.FAILED,
            error='The server stopped saying how this deploy went. Deploy again once it is online.',
            finished_at=timezone.now(),
            sealed_instructions='',
            updated_at=timezone.now(),
        )
        DeployEvents.changed(ids)
        return swept
