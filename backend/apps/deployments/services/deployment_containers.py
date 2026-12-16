"""`DeploymentContainers` — the containers a deployed project runs, as its servers last reported them: its one server's,
or every server's of its infrastructure for one deployed across them."""

from __future__ import annotations

from apps.machines.enums import MachineState
from apps.machines.models import Machine

from apps.deployments.models import Deployment

__all__ = ['DeploymentContainers']

#: Whose a container is, as its server reports it: a Compose project's, or a stack's across servers.
GROUP_KINDS = ('compose', 'stack')
#: What a container says about itself, of what its server reports, beside its ports.
SHOWN = ('name', 'service', 'image', 'state', 'health', 'started_at')


class DeploymentContainers:
    @classmethod
    def of(cls, deployment: Deployment) -> list[dict]:
        """Its project's containers, by service. None when its server is gone."""
        mine = [
            {
                **{key: str(container.get(key) or '') for key in SHOWN},
                'ports': list(container.get('ports') or []),
                'exposed': list(container.get('exposed') or []),
            }
            for _, container in cls.located(deployment)
        ]
        return sorted(mine, key=lambda container: (container['service'], container['name']))

    @staticmethod
    def located(deployment: Deployment) -> list[tuple[Machine, dict]]:
        """Each of its containers with the server it runs on: those of its Compose project on its server, or of its
        stack on any of its infrastructure's."""
        machine = deployment.machine
        if machine is None:
            return []
        nodes = Machine.objects.filter(infrastructure_id=machine.infrastructure_id) if machine.infrastructure_id else [machine]
        return [
            (node, container)
            for node in nodes
            for container in node.containers or []
            if isinstance(container, dict)
            and container.get('group_kind') in GROUP_KINDS and container.get('group') == deployment.name
        ]

    @staticmethod
    def server(deployment: Deployment) -> dict:
        """Whether its server is connected now, and when it last reported: while it is not, its containers are only as
        it last said, and may not run any more."""
        machine = deployment.machine
        return {
            'is_server_online': machine is not None and machine.state == MachineState.ONLINE,
            'reported_at': machine.last_seen_at if machine is not None else None,
        }
