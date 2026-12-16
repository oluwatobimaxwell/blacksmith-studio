"""`EnvironmentServers` — where an environment deploys, in brief."""

from __future__ import annotations

from apps.machines.enums import MachineState

from apps.deployments.models import DeployTarget
from apps.deployments.services.servers_summary import ServersSummary

__all__ = ['EnvironmentServers']


class EnvironmentServers:
    @staticmethod
    def of(target: DeployTarget) -> ServersSummary | None:
        """None while it deploys nowhere."""
        infrastructure = target.infrastructure
        if infrastructure is None:
            return None
        states = list(infrastructure.nodes.exclude(state=MachineState.WAITING).values_list('state', flat=True))
        return ServersSummary(infrastructure=infrastructure.name, total=len(states), online=states.count(MachineState.ONLINE))
