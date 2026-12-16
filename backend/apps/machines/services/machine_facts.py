"""`MachineFacts` — what an agent says about its machine, kept to what we show."""

from __future__ import annotations

from typing import Any

from apps.machines.services.machine_reach import MachineReach

__all__ = ['MachineFacts']

#: The facts kept, and the longest text each may be.
FACTS = {
    'os': 120, 'kernel': 120, 'arch': 32, 'hostname': 120, 'docker': 40, 'agent': 40, 'public_ip': 45,
    'swarm_node_id': 64, 'swarm_state': 16,
}
NUMBERS_FACTS = ('cpus', 'memory_bytes')
USAGE = ('load', 'memory_free_bytes', 'disk_free_bytes', 'disk_total_bytes', 'containers')
#: Each container's text kept, and its longest.
CONTAINER = {
    'id': 12, 'name': 128, 'image': 200, 'state': 16, 'health': 16, 'started_at': 40, 'created_at': 40,
    'group': 128, 'group_kind': 16, 'service': 128,
}
#: Each container's yes-or-no facts kept: what the security center checks.
CONTAINER_FLAGS = ('privileged', 'docker_socket')
#: As many as an agent sends, and the ports of each.
MOST_CONTAINERS = 300
MOST_PORTS = 20


class MachineFacts:
    """An agent runs on someone else's machine: what it sends is cut to known keys and sizes before it is kept."""

    @staticmethod
    def clean(facts: Any) -> dict:
        given = facts if isinstance(facts, dict) else {}
        kept = {key: str(given[key])[:limit] for key, limit in FACTS.items() if given.get(key) not in (None, '')}
        kept.update({key: given[key] for key in NUMBERS_FACTS if MachineFacts._number(given.get(key))})
        if 'public_ip' in kept and not MachineReach.is_public(kept['public_ip']):
            del kept['public_ip']
        return kept

    @staticmethod
    def clean_usage(usage: Any) -> dict:
        given = usage if isinstance(usage, dict) else {}
        return {key: given[key] for key in USAGE if MachineFacts._number(given.get(key))}

    @staticmethod
    def clean_containers(containers: Any) -> list[dict]:
        given = containers if isinstance(containers, list) else []
        kept = []
        for container in given[:MOST_CONTAINERS]:
            if not isinstance(container, dict):
                continue
            kept.append({
                **{key: str(container.get(key) or '')[:limit] for key, limit in CONTAINER.items()},
                'ports': MachineFacts._ports(container.get('ports')),
                'exposed': MachineFacts._ports(container.get('exposed')),
                **{flag: container.get(flag) is True for flag in CONTAINER_FLAGS},
            })
        return kept

    @staticmethod
    def _ports(ports: Any) -> list[str]:
        """A container's ports as text, published (`80→8080/tcp`) or inside its network (`8080/tcp`)."""
        given = ports if isinstance(ports, list) else []
        return [str(port)[:40] for port in given[:MOST_PORTS]]

    @staticmethod
    def _number(value: Any) -> bool:
        return isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value < 10**15
