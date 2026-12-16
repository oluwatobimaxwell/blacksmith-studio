"""`LiveEnvironments` — a project's deployed environments, as their servers last reported them."""

from __future__ import annotations

from typing import Any

from apps.security.services.live_environment import LiveEnvironment

__all__ = ['LiveEnvironments']


class LiveEnvironments:
    """Only those serving a deploy: a branch taken down, or one never deployed, runs nothing to check."""

    @staticmethod
    def of(project: Any) -> list[LiveEnvironment]:
        from apps.deployments.models import Environment
        from apps.deployments.services import DeploySetups, DeploymentContainers, Deployments, EnvironmentVariables

        reader, live = EnvironmentVariables(DeploySetups.of(project)), []
        for environment in Environment.objects.filter(project=project).order_by('created_at'):
            deployment = Deployments.served(environment)
            if deployment is None:
                continue
            variables = reader.resolved(environment)
            keys = {key for pairs in variables.values.values() for key, value in pairs.items() if value}
            live.append(LiveEnvironment(
                name=environment.shown_name,
                kind=environment.kind,
                containers=tuple((node.name, container) for node, container in DeploymentContainers.located(deployment)),
                plain_keys=frozenset(keys - variables.secret_keys),
            ))
        return live
