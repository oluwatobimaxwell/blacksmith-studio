"""`MachineContainers` — the containers on this machine, each with the group it belongs to."""

from __future__ import annotations

from typing import Any

from services.machine_agent.agent.edge_router import PART_LABEL
from services.machine_agent.agent.project_labels import COMPOSE_LABEL, STACK_LABEL

__all__ = ['MachineContainers']

#: More than any one machine should run; a report stays small.
MOST = 300

#: The addresses Docker binds a port on to open it on every interface.
EVERY_INTERFACE = ('', '0.0.0.0', '::')

#: Where a container's group comes from, first found wins: a preview's address, a Compose project, a Swarm stack.
GROUPS = (
    ('preview', 'blacksmith.preview.host'),
    ('compose', COMPOSE_LABEL),
    ('stack', STACK_LABEL),
)
SERVICES = ('blacksmith.preview.service', 'com.docker.compose.service', 'com.docker.swarm.service.name')


class MachineContainers:
    """Read from the Docker API without asking each container for its stats, which would be one call each."""

    def __init__(self, docker: Any, own_id: str = '') -> None:
        self._docker = docker
        self._own_id = own_id

    def list(self) -> list[dict]:
        return [self._describe(container) for container in self._docker.containers.list(all=True)[:MOST]]

    def _describe(self, container: Any) -> dict:
        attrs = container.attrs or {}
        labels = (attrs.get('Config') or {}).get('Labels') or {}
        kind, group = next(((kind, labels[label]) for kind, label in GROUPS if labels.get(label)), ('other', ''))
        if (container.id.startswith(self._own_id) and self._own_id) or labels.get(PART_LABEL):
            kind, group = 'agent', 'Blacksmith Experience'
        state = attrs.get('State') or {}
        return {
            'id': container.id[:12],
            'name': container.name,
            'image': (attrs.get('Config') or {}).get('Image', ''),
            'state': state.get('Status', ''),
            'health': (state.get('Health') or {}).get('Status', ''),
            'started_at': state.get('StartedAt', ''),
            'created_at': attrs.get('Created', ''),
            'group': group,
            'group_kind': kind,
            'service': next((labels[label] for label in SERVICES if labels.get(label)), ''),
            'ports': self._ports(attrs),
            'exposed': self._exposed(attrs),
            # What the security center checks: a container that can do anything on the machine.
            'privileged': bool((attrs.get('HostConfig') or {}).get('Privileged')),
            'docker_socket': any(str(mount.get('Source', '')).endswith('docker.sock') for mount in attrs.get('Mounts') or []),
        }

    @staticmethod
    def _exposed(attrs: dict) -> list[str]:
        """The ports it listens on inside its network, published or not: "3000/tcp"."""
        exposed = ((attrs.get('Config') or {}).get('ExposedPorts')) or {}
        bound = ((attrs.get('NetworkSettings') or {}).get('Ports')) or {}
        return sorted(set(exposed) | set(bound))

    @staticmethod
    def _ports(attrs: dict) -> list[str]:
        """The ports published on the machine, as `host→container`: "80→8080/tcp", and "127.0.0.1:5432→5432/tcp" for
        one opened on a single address rather than every interface."""
        bound = ((attrs.get('NetworkSettings') or {}).get('Ports')) or {}
        published = []
        for inside, outside in bound.items():
            for binding in outside or []:
                address = binding.get('HostIp') or ''
                prefix = '' if address in EVERY_INTERFACE else f'{address}:'
                published.append(f"{prefix}{binding.get('HostPort', '')}→{inside}")
        return sorted(set(published))
