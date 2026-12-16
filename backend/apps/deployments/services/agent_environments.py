"""`AgentEnvironments` — a teammate reading the environments a project's people made in Infrastructures, adding one and
renaming or retyping one when the developer asks, in words. Never removing one: the developer does that."""

from __future__ import annotations

from typing import Any

from apps.machines.enums import DeployMode
from apps.machines.services import Infrastructures

from apps.deployments.enums import EnvironmentKind, RuntimeState
from apps.deployments.errors import DeployRefused
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.environment_runtime import EnvironmentRuntime
from apps.deployments.services.target_deploys import TargetDeploys

__all__ = ['AgentEnvironments']

#: Said when a type is not one of an environment's.
KIND_PROBLEM = f'Give a type of {", ".join(EnvironmentKind.values)}.'


class AgentEnvironments:
    def __init__(self, project: Any) -> None:
        self._project = project

    def listing(self) -> str:
        """Each one: its name and type, where it deploys and how, what it sets differently from the project, and whether
        what it serves is running."""
        setup = DeploySetups.of(self._project)
        environments = DeployTargets.listed(setup)
        if not environments:
            return (
                'The project has no environments yet. The developer adds them in Infrastructures; you can add one with '
                '`add_environment` when they ask.'
            )
        return '\n'.join(['The project\'s environments, production first, then staging, feature and other:', *(self._line(each) for each in environments)])

    def add(self, name: str, kind: str) -> tuple[str, int]:
        """Pointed nowhere: the developer picks its infrastructure in Infrastructures."""
        if kind not in EnvironmentKind.values:
            return KIND_PROBLEM, 400
        try:
            environment = DeployTargets.create(DeploySetups.of(self._project), name=name, kind=kind)
        except DeployRefused as refused:
            return f'It was not added: {refused}', 400
        return (
            f'Added {environment.name}, a {EnvironmentKind(kind).label.lower()} environment. It deploys nowhere yet: '
            'the developer opens it in Infrastructures and picks the servers it deploys to.',
            201,
        )

    def change(self, name: str, *, new_name: str = '', kind: str = '') -> tuple[str, int]:
        """Renamed, or given another type; where it deploys and what it overrides stay."""
        setup = DeploySetups.of(self._project)
        environment = DeployTargets.named(setup, name)
        if environment is None:
            return f'The project has no environment called {name}. Read `environments` for the ones there are.', 404
        if kind and kind not in EnvironmentKind.values:
            return KIND_PROBLEM, 400
        if not new_name.strip() and not kind:
            return 'Give it a new name, a new type, or both.', 400
        try:
            DeployTargets.change(environment, name=new_name or None, kind=kind or None)
        except DeployRefused as refused:
            return f'It was not changed: {refused}', 400
        return f'{environment.name} is now a {EnvironmentKind(environment.kind).label.lower()} environment.', 200

    @staticmethod
    def _line(environment) -> str:
        infrastructure = environment.infrastructure
        where = (
            f'deploys to {infrastructure.name} ({"across servers" if Infrastructures.mode(infrastructure) == DeployMode.SWARM else "one server"})'
            if infrastructure is not None else 'deploys nowhere yet'
        )
        overrides = ', '.join(sorted(environment.overrides or {})) or 'nothing'
        runtime = EnvironmentRuntime.of(TargetDeploys(environment).served())
        running = 'nothing served yet' if runtime.state == RuntimeState.NONE else ': '.join(filter(None, [runtime.state.label.lower(), runtime.detail]))
        return f'- {environment.name} ({EnvironmentKind(environment.kind).label.lower()}): {where}; overrides {overrides}; {running}'
