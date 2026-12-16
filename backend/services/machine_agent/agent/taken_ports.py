"""`TakenPorts` — the ports on this server already opened by containers of other projects, so a deploy that would open
one of them stops with a sentence rather than Docker's."""

from __future__ import annotations

import re

from services.machine_agent.agent.docker_command import DockerCommand
from services.machine_agent.agent.project_labels import COMPOSE_LABEL

__all__ = ['TakenPorts']

#: `0.0.0.0:8001->8001/tcp`: the port on the server.
BOUND = re.compile(r':(\d+)->')
FORMAT = '{{.Label "' + COMPOSE_LABEL + '"}}\t{{.Names}}\t{{.Ports}}'


class TakenPorts:
    """Read from `docker ps`: running containers only, as a stopped one holds no port."""

    @classmethod
    async def read(cls, project: str) -> dict[int, str]:
        _, output = await DockerCommand.output(['docker', 'ps', '--format', FORMAT])
        return cls.parse(output, project)

    @staticmethod
    def parse(output: str, project: str) -> dict[int, str]:
        """Each port on the server and the container holding it, leaving out `project`'s own, which its deploy
        replaces."""
        taken: dict[int, str] = {}
        for line in output.splitlines():
            owner, _, rest = line.partition('\t')
            name, _, ports = rest.partition('\t')
            if owner == project:
                continue
            for port in BOUND.findall(ports):
                taken.setdefault(int(port), name)
        return taken

    @staticmethod
    def published(config: dict) -> list[tuple[str, int]]:
        """Each service and the port it would open on the server, as Compose reads the project."""
        found = []
        for name, spec in (config.get('services') or {}).items():
            for port in (spec or {}).get('ports') or []:
                published = str(port.get('published') or '') if isinstance(port, dict) else ''
                if published.isdigit():
                    found.append((name, int(published)))
        return found

    @staticmethod
    def problem(wanted: list[tuple[str, int]], taken: dict[int, str]) -> str:
        for service, port in wanted:
            if port in taken:
                return (
                    f'Port {port} on this server is already open for {taken[port]}, so {service} cannot open it too. '
                    f"Give {service} another server port in this environment's Configuration, or open none."
                )
        return ''
