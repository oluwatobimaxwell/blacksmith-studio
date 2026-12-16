"""`FeatureEnvironments` — a branch on the project's feature environment: its own record, made on its first deploy, on
the feature target's infrastructure, with the feature target's settings and variables; deployed again on each push to
its branch, and taken down with its data when its pull request merges or closes, or by hand."""

from __future__ import annotations

import logging
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.machines.models import Machine
from apps.machines.services import AgentVersion
from apps.previews.services import PreviewError
from apps.projects.models import Project
from apps.realtime_v2 import RealtimeBus

from apps.deployments.enums import DeploymentState, DeployTrigger, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, Environment
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environment_deploys import EnvironmentDeploys
from apps.deployments.services.environment_moves import EnvironmentMoves
from apps.deployments.services.environments import Environments
from apps.deployments.services.port_assignments import PortAssignments

__all__ = ['FeatureEnvironments']

logger = logging.getLogger(__name__)


class FeatureEnvironments:
    """Deployed on request only. A deploy the infrastructure cannot take is refused in a sentence and leaves no record:
    the record and the deploy are written together, and the runner hears of it once they are."""

    NO_BRANCH = 'Push this work to its branch first: a branch deploys once it has commits.'
    NOT_DEPLOYED = 'This branch is not on the feature environment.'

    @staticmethod
    def for_branch(project: Project, branch: str) -> Environment | None:
        return Environment.objects.filter(project=project, kind=EnvironmentKind.FEATURE, branch=branch).first()

    @classmethod
    def deploy(
        cls, project: Project, branch: str, *, user: Any = None, trigger: str = DeployTrigger.BUTTON, copy_data: bool = False,
        rebuild: bool = False,
    ) -> Deployment:
        """Its branch's newest commit. Its first deploy, and the first after it was taken down, start from a copy of
        staging's data; another does with `copy_data`, replacing its own. With `rebuild`, its images are built from
        scratch."""
        if not branch:
            raise DeployRefused(cls.NO_BRANCH)
        with transaction.atomic():
            environment = Environments.ensure(project, EnvironmentKind.FEATURE, branch)
            starts = not environment.is_up or not environment.deployments.exists()
            if not environment.is_up:
                environment.taken_down_at = None
                environment.save(update_fields=['taken_down_at', 'updated_at'])
            return EnvironmentDeploys().deploy(environment, user=user, trigger=trigger, copy_data=copy_data or starts, rebuild=rebuild)

    @classmethod
    def take_down(cls, environment: Environment | None, *, user: Any = None) -> Environment:
        """Its containers, volumes and folder removed from each server it ran on, a deploy still running stopped first;
        a server offline finishes when it is back. Refused while a server it ran on, online or not, has a runner too
        old to take its data, so nothing is left half there; and for a branch not up."""
        if environment is None or not environment.is_up:
            raise DeployRefused(cls.NOT_DEPLOYED)
        servers = list(Machine.objects.filter(deployments__environment=environment).distinct())
        old = next((server for server in servers if not AgentVersion.purges_environments(server)), None)
        if old is not None:
            raise DeployRefused(
                f'{old.name} runs an older runner, which cannot take a branch down with its data. Update it from your '
                'workspace settings, under Machines, then take it down again.',
            )
        running = Deployment.objects.filter(environment=environment, state=DeploymentState.RUNNING).first()
        if running is not None:
            Deployments.stop(running, user=user)
        for server in servers:
            EnvironmentMoves.take_off(server, environment.label, purge=True)
        PortAssignments.release(environment)
        environment.taken_down_at = timezone.now()
        environment.save(update_fields=['taken_down_at', 'updated_at'])
        transaction.on_commit(lambda: RealtimeBus.environment.publish(environment.project_id, 'changed', environments=[str(environment.pk)]))
        return environment

    @classmethod
    def on_push(cls, repo_full_name: str, branch: str) -> None:
        """A push to a branch on the feature environment of any project on that repository deploys it again; one taken
        down, or never deployed, stays as it is."""
        for environment in cls._live_on(repo_full_name, branch):
            try:
                EnvironmentDeploys().deploy(environment, trigger=DeployTrigger.PUSH)
            except PreviewError as refused:
                logger.info('deployments: push to %s not deployed for %s: %s', branch, environment.label, refused)

    @classmethod
    def on_pull_request_closed(cls, repo_full_name: str, branch: str) -> None:
        """Its pull request merged or closed: the branch is taken down wherever it runs."""
        for environment in cls._live_on(repo_full_name, branch):
            try:
                cls.take_down(environment)
            except PreviewError as refused:
                logger.warning('deployments: %s not taken down for %s: %s', branch, environment.label, refused)

    @classmethod
    def is_up_on(cls, repo_full_name: str, branch: str) -> bool:
        """Whether any project on that repository has the branch up on its feature environment."""
        return cls._up_on(repo_full_name, branch).exists()

    @classmethod
    def _live_on(cls, repo_full_name: str, branch: str) -> list[Environment]:
        return list(cls._up_on(repo_full_name, branch).select_related('project'))

    @staticmethod
    def _up_on(repo_full_name: str, branch: str):
        if not (repo_full_name and branch):
            return Environment.objects.none()
        return Environment.objects.up().filter(kind=EnvironmentKind.FEATURE, branch=branch, project__repo_full_name__iexact=repo_full_name)
