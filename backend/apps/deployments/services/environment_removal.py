"""`EnvironmentRemoval` — an environment removed with what is its alone: its configuration and variables, and the
servers it deploys to when nothing else deploys there."""

from __future__ import annotations

from typing import Any

from apps.machines.errors import MachineRefused
from apps.machines.models import Machine
from apps.machines.services import Infrastructures, MachineLinks
from utils.capabilities import Capabilities

from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeployTarget
from apps.deployments.services.removal_plan import RemovalPlan

__all__ = ['EnvironmentRemoval']


class EnvironmentRemoval:
    @staticmethod
    def may_remove_servers(request: Any, target: DeployTarget) -> bool:
        """Removing servers is for the workspace's owners and admins, as on its Machines page."""
        return Capabilities(request).check('can_manage_machines', organization=target.setup.project.organization).state

    @staticmethod
    def plan(target: DeployTarget, *, can_manage_machines: bool) -> RemovalPlan:
        """Its servers go with it when nothing else deploys to them and whoever removes it may remove servers."""
        infrastructure = target.infrastructure
        if infrastructure is None:
            return RemovalPlan(servers=(), removes_servers=False, shared_with=())
        others = DeployTarget.objects.filter(infrastructure=infrastructure).exclude(pk=target.pk).select_related('setup__project')
        shared_with = tuple(f'{each.setup.project.name} / {each.name}' for each in others)
        servers = tuple(each.name for each in infrastructure.nodes.all())
        return RemovalPlan(servers=servers, removes_servers=bool(servers) and not shared_with and can_manage_machines, shared_with=shared_with)

    def remove(self, target: DeployTarget, *, can_manage_machines: bool) -> None:
        """Its servers removed first when the plan says so, the main one last so no handover is needed, then it."""
        if self.plan(target, can_manage_machines=can_manage_machines).removes_servers:
            for machine in self._servers_main_last(target):
                try:
                    MachineLinks.remove(machine)
                except MachineRefused as refused:
                    raise DeployRefused(str(refused)) from refused
        target.delete()

    @staticmethod
    def _servers_main_last(target: DeployTarget) -> list[Machine]:
        infrastructure = target.infrastructure
        main = Infrastructures.node(infrastructure)
        nodes = list(infrastructure.nodes.all())
        return [each for each in nodes if each != main] + [each for each in nodes if each == main]
