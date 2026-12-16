"""`AgentEnvironment` — which of a project's environments in Infrastructures a teammate's deployment tool acts on."""

from __future__ import annotations

from typing import Any

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeployTarget
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets

__all__ = ['AgentEnvironment']


class AgentEnvironment:
    def __init__(self, project: Any) -> None:
        self._setup = DeploySetups.of(project)
        self._setup.project = project

    def pick(self, named: str = '', viewed: str = '') -> DeployTarget:
        """The one named, by name or id; else the one the developer was looking at, by its id; else the one the
        project's staging deploys go to; else its first, production first."""
        if named.strip():
            found = DeployTargets.named(self._setup, named)
            if found is None:
                names = ', '.join(each.name for each in DeployTargets.listed(self._setup)) or 'none yet'
                raise DeployRefused(f'This project has no environment called {named.strip()}. Its environments: {names}.')
            return found
        found = (
            DeployTargets.find(self._setup, viewed) or DeployTargets.of(self._setup, EnvironmentKind.STAGING)
            or next(iter(DeployTargets.listed(self._setup)), None)
        )
        if found is None:
            raise DeployRefused('The project has no environments yet. The developer adds them in Infrastructures.')
        return found
