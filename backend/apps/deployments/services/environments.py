"""`Environments` — a project's environments on its workspace's server."""

from __future__ import annotations

from apps.projects.models import Project
from utils.uuid_text import UuidText

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Environment
from apps.deployments.services.environment_labels import EnvironmentLabels

__all__ = ['Environments']


class Environments:
    @classmethod
    def of(cls, project: Project) -> list[Environment]:
        """Every one it has; staging always, made the first time it is asked for."""
        cls.staging(project)
        return list(Environment.objects.filter(project=project))

    @classmethod
    def staging(cls, project: Project) -> Environment:
        return cls.ensure(project, EnvironmentKind.STAGING)

    @staticmethod
    def ensure(project: Project, kind: str, branch: str = '') -> Environment:
        """The project's record of `kind`, a feature environment's of `branch`: made, with its label, the first time."""
        # A feature environment is one per branch; staging and production are one each, whatever branch they keep.
        by_branch = {'branch': branch} if kind == EnvironmentKind.FEATURE else {}
        environment, _ = Environment.objects.get_or_create(
            project=project, kind=kind, **by_branch, defaults={'label': EnvironmentLabels.of(project, kind, branch)},
        )
        environment.project = project
        return environment

    @staticmethod
    def find(project: Project, environment_id: str | None) -> Environment:
        environment = (
            Environment.objects.filter(project=project, pk=environment_id).first()
            if UuidText.is_valid(environment_id) else None
        )
        if environment is None:
            raise DeployRefused('That environment is not one of this project\'s.')
        return environment
