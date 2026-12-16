"""`Deployments` — one of a project's deploys, and stopping it."""

from __future__ import annotations

from typing import Any

from django.db.models.functions import Length, Substr
from django.utils import timezone

from apps.machines.services import AgentChannel
from apps.projects.models import Project
from utils.display_name import display_name
from utils.uuid_text import UuidText

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services.deploy_events import DeployEvents

__all__ = ['Deployments']

#: Said of a deploy asked for by another project.
NOT_OURS = 'That deploy is not one of this project\'s.'

#: As many of an environment's deploys as its history shows.
HISTORY = 50


class Deployments:
    @staticmethod
    def find(project: Project, deployment_id: str) -> Deployment:
        found = Deployment.objects.filter(pk=deployment_id, environment__project=project).first() if UuidText.is_valid(deployment_id) else None
        if found is None:
            raise DeployRefused(NOT_OURS)
        return found

    @staticmethod
    def find_with_log_after(project: Project, deployment_id: str, after: int) -> Deployment:
        """One deploy with only the part of its build log after `after` characters, read from the database alone, and
        its whole length to ask after next; from the start when `after` is past its end."""
        found = (
            Deployment.objects.defer('log').filter(pk=deployment_id, environment__project=project)
            .annotate(log_cursor=Length('log'), log_after=Substr('log', after + 1))
            .first() if UuidText.is_valid(deployment_id) else None
        )
        if found is None:
            raise DeployRefused(NOT_OURS)
        if after > found.log_cursor:
            found.log_after = Deployment.objects.values_list('log', flat=True).get(pk=found.pk)
        return found

    @staticmethod
    def history(environments: Any) -> list[Deployment]:
        """The newest deploys of those environments, as many as a history shows."""
        return list(
            Deployment.objects.filter(environment__in=environments).select_related('machine', 'started_by').order_by('-created_at')[:HISTORY]
        )

    @staticmethod
    def served(environment: Any) -> Deployment | None:
        """What an environment serves: its newest deploy that went live; nothing once its branch is taken down."""
        if not environment.is_up:
            return None
        return (
            Deployment.objects.filter(environment=environment, state=DeploymentState.SUCCEEDED).select_related('machine').order_by('-created_at').first()
        )

    @staticmethod
    def live(deployment: Deployment) -> Deployment:
        """It, when it is what its environment serves: the newest of its deploys that went live. Only that one runs."""
        newest = (
            Deployment.objects.filter(environment_id=deployment.environment_id, state=DeploymentState.SUCCEEDED)
            .order_by('-created_at').values_list('pk', flat=True).first()
        )
        if deployment.environment_id is None or newest != deployment.pk:
            raise DeployRefused('Only the deploy being served is running. Its build log is all this one has.')
        return deployment

    @staticmethod
    def stop(deployment: Deployment, *, user: Any) -> Deployment:
        """Ended here at once, whether or not its server answers, and never sent to it again; its server is told to stop
        it, which drops it if it has not started and stops Docker Compose if it has."""
        stopped_by = f'{display_name(user)} stopped this deploy.' if user else 'This deploy was stopped.'
        ended = Deployment.objects.filter(pk=deployment.pk, state=DeploymentState.RUNNING).update(
            state=DeploymentState.STOPPED, error=stopped_by, finished_at=timezone.now(), sealed_instructions='',
            updated_at=timezone.now(),
        )
        if not ended:
            raise DeployRefused('That deploy has already ended.')
        if deployment.machine_id:
            AgentChannel.send(deployment.machine_id, {'type': 'machine.stop_deploy', 'id': str(deployment.pk)})
        DeployEvents.changed([deployment.pk])
        deployment.refresh_from_db()
        return deployment
