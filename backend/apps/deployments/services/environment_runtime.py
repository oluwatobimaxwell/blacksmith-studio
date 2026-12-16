"""`EnvironmentRuntime` — the one rule for whether what an environment serves is running, read by the dashboard,
Infrastructures and the teammate alike."""

from __future__ import annotations

from typing import Sequence

from apps.machines.enums import MachineState
from utils.spoken_list import spoken_list

from apps.deployments.enums import RuntimeState
from apps.deployments.models import Deployment
from apps.deployments.services.deployment_containers import DeploymentContainers
from apps.deployments.services.runtime_health import RuntimeHealth

__all__ = ['EnvironmentRuntime']


class EnvironmentRuntime:
    """From what its servers last reported: a deploy that went live says only that its containers started, not that
    they still run."""

    @classmethod
    def of(cls, served: Sequence[Deployment]) -> RuntimeHealth:
        """The worst of what an environment serves: one deploy, or one per branch for a feature environment, each then
        named by its branch."""
        healths = [cls._branch_named(each, cls.of_deployment(each)) if len(served) > 1 else cls.of_deployment(each) for each in served]
        return max(healths, key=lambda health: RuntimeState.rank(health.state), default=RuntimeHealth(RuntimeState.NONE))

    @classmethod
    def of_deployment(cls, deployment: Deployment) -> RuntimeHealth:
        machine = deployment.machine
        if machine is None:
            return RuntimeHealth(RuntimeState.DOWN, 'Its server was removed.')
        if machine.state != MachineState.ONLINE:
            return RuntimeHealth(RuntimeState.DOWN, f'Its server, {machine.name}, is offline.')
        located = DeploymentContainers.located(deployment)
        online = [container for node, container in located if node.state == MachineState.ONLINE]
        if not any(cls._runs(container) for container in online):
            return RuntimeHealth(RuntimeState.DOWN, 'None of its services is running.')
        stopped = sorted({cls._service(container) for container in online if not cls._runs(container)})
        offline = sorted({node.name for node, _ in located if node.state != MachineState.ONLINE})
        problems = []
        if stopped:
            problems.append(f'{spoken_list(stopped)} {cls._verb(stopped)} not running.')
        if offline:
            problems.append(f'Some of its services are on {spoken_list(offline)}, which {cls._verb(offline)} offline.')
        return RuntimeHealth(RuntimeState.DEGRADED, ' '.join(problems)) if problems else RuntimeHealth(RuntimeState.RUNNING)

    @staticmethod
    def _runs(container: dict) -> bool:
        """Up, and not failing its health check; one still starting counts, as a deploy waits for it."""
        return container.get('state') == 'running' and container.get('health') != 'unhealthy'

    @staticmethod
    def _service(container: dict) -> str:
        return str(container.get('service') or container.get('name') or 'A service')

    @staticmethod
    def _verb(names: list[str]) -> str:
        return 'is' if len(names) == 1 else 'are'

    @staticmethod
    def _branch_named(deployment: Deployment, health: RuntimeHealth) -> RuntimeHealth:
        if not health.detail or not deployment.branch:
            return health
        return RuntimeHealth(health.state, f'{deployment.branch}: {health.detail}')
