"""`ServiceSpecs` — what Swarm says of its services: each one's spec, the node it is pinned to, its replicas and the
volumes it mounts."""

from __future__ import annotations

import json
from collections.abc import Callable

from services.machine_agent.agent.docker_cli import DockerCli

__all__ = ['ServiceSpecs']

PINNED = 'node.id == '


class ServiceSpecs:
    def __init__(self, run: Callable[[list[str]], str] = DockerCli.run) -> None:
        self._run = run

    def names(self) -> list[str]:
        """Every service of the swarm, of every stack."""
        return [name for name in self._run(['service', 'ls', '--format', '{{.Name}}']).split() if name]

    def of(self, names: list[str]) -> dict[str, dict]:
        """Each service's spec, by name, in one call."""
        if not names:
            return {}
        lines = self._run(['service', 'inspect', '--format', '{{json .Spec}}', *names]).splitlines()
        return {spec['Name']: spec for spec in (json.loads(line) for line in lines if line.strip())}

    @staticmethod
    def pinned(spec: dict) -> str:
        """The node it is pinned to; empty for one that may run on any."""
        constraints = ((spec.get('TaskTemplate') or {}).get('Placement') or {}).get('Constraints') or []
        return next((joined[len(PINNED):] for joined in (' '.join(each.split()) for each in constraints) if joined.startswith(PINNED)), '')

    @staticmethod
    def replicas(spec: dict) -> int:
        return int(((spec.get('Mode') or {}).get('Replicated') or {}).get('Replicas') or 1)

    @staticmethod
    def volumes(spec: dict) -> list[str]:
        mounts = ((spec.get('TaskTemplate') or {}).get('ContainerSpec') or {}).get('Mounts') or []
        return list(dict.fromkeys(each['Source'] for each in mounts if each.get('Type') == 'volume' and each.get('Source')))
