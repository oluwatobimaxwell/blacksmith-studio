"""`StackCommands` — the Docker commands for a project deployed as a Swarm stack, said one way wherever they run."""

from __future__ import annotations

from services.machine_agent.agent.docker_command import DockerCommand
from services.machine_agent.agent.project_labels import STACK_LABEL

__all__ = ['StackCommands']


class StackCommands:
    @staticmethod
    def remove(name: str) -> list[str]:
        """Its services taken down, waiting until they are; its volumes kept."""
        return ['docker', 'stack', 'rm', '--detach=false', name]

    @staticmethod
    def services(name: str) -> list[str]:
        """Its services' names, one a line."""
        return ['docker', 'stack', 'services', '--format', '{{.Name}}', name]

    @staticmethod
    def volumes(name: str) -> list[str]:
        """The names of the volumes it made on this server, one a line."""
        return ['docker', 'volume', 'ls', '-q', '--filter', f'label={STACK_LABEL}={name}']

    @staticmethod
    def networks(name: str) -> list[str]:
        """The ids of the networks it made, one a line."""
        return ['docker', 'network', 'ls', '-q', '--filter', f'label={STACK_LABEL}={name}']

    @classmethod
    async def running(cls, name: str) -> list[str]:
        """Its services, as Swarm knows them: none when it is not a stack, or on a server that is not a manager."""
        code, output = await DockerCommand.output(cls.services(name))
        return output.split() if code == 0 else []
