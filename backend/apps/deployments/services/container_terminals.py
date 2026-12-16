"""`ContainerTerminals` — a shell in one of the served deploy's containers, for a person who manages the project: opened
through its server's runner, and what passes both ways relayed between the browser and the runner."""

from __future__ import annotations

import re
from typing import Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.cache import cache
from django.utils import timezone

from apps.machines.enums import MachineState
from apps.machines.services import AgentChannel, AgentVersion
from apps.projects.access import ProjectAccess
from utils.uuid_text import UuidText

from apps.deployments.errors import TerminalRefused
from apps.deployments.models import TerminalSession
from apps.deployments.services.deployment_containers import DeploymentContainers
from apps.deployments.services.deployments import Deployments

__all__ = ['ContainerTerminals']

#: Which machine each open terminal is on, so what a runner sends is relayed only from the one it was opened on.
MACHINE_SECONDS = 4 * 60 * 60
CONTAINER_NAME = re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$')
#: What the browser may send, and what the runner is told for each.
FROM_BROWSER = {'input': 'terminal_input', 'resize': 'terminal_resize'}
#: What the runner says, relayed to the browser.
FROM_RUNNER = ('terminal_ready', 'terminal_output', 'terminal_exit')


class ContainerTerminals:
    @staticmethod
    def group(terminal_id: Any) -> str:
        """Where the browser that opened it listens."""
        return f'terminal.{terminal_id}'

    def open(self, *, user: Any, project_id: str, deployment_id: str, container: str, cols: str, rows: str) -> TerminalSession:
        """Only for a person who manages the project, and only in a container of the deploy its environment serves, on
        a server online with a runner that opens terminals: the one the container runs on, of those it deploys to.
        `cols` and `rows` as the address gave them."""
        project = ProjectAccess.require_project(user, project_id)
        ProjectAccess.require_can_manage_project(user, project)
        if not CONTAINER_NAME.match(container or ''):
            raise TerminalRefused('Say which container to open a terminal in.')
        deployment = Deployments.live(Deployments.find(project, deployment_id))
        machine = next((node for node, each in DeploymentContainers.located(deployment) if each.get('name') == container), deployment.machine)
        if machine is None or machine.state != MachineState.ONLINE:
            raise TerminalRefused('The server is offline, so a terminal cannot open.')
        if not AgentVersion.opens_terminals(machine):
            raise TerminalRefused('This server runs an older runner, which cannot open terminals. Update it from the workspace\'s servers.')
        session = TerminalSession.objects.create(project=project, deployment=deployment, machine=machine, container=container, opened_by=user)
        cache.set(self._machine_key(session.pk), str(machine.pk), MACHINE_SECONDS)
        self._to_runner(str(machine.pk), {
            'type': 'terminal_open', 'id': str(session.pk), 'project': deployment.name, 'container': container,
            'cols': int(cols) if str(cols).isdigit() else 80, 'rows': int(rows) if str(rows).isdigit() else 24,
        })
        return session

    def send(self, terminal_id: str, content: dict) -> None:
        """What the person typed, or the terminal's new size, to its runner."""
        kind = FROM_BROWSER.get(content.get('type'))
        machine_id = cache.get(self._machine_key(terminal_id))
        if kind is None or machine_id is None:
            return
        if kind == 'terminal_input':
            self._to_runner(machine_id, {'type': kind, 'id': terminal_id, 'data': str(content.get('data') or '')})
        else:
            self._to_runner(machine_id, {'type': kind, 'id': terminal_id, 'cols': int(content.get('cols') or 0), 'rows': int(content.get('rows') or 0)})

    def close(self, terminal_id: str) -> None:
        """The person left: the runner hangs up on the shell, and the record says when it ended."""
        machine_id = cache.get(self._machine_key(terminal_id))
        if machine_id is not None:
            self._to_runner(machine_id, {'type': 'terminal_close', 'id': terminal_id})
        TerminalSession.objects.filter(pk=terminal_id, ended_at__isnull=True).update(ended_at=timezone.now())

    @classmethod
    def receive(cls, machine_id: Any, message: dict) -> None:
        """What a runner says of a terminal, relayed to its browser: only from the machine it was opened on. Its end is
        kept on the record."""
        terminal_id = str(message.get('id') or '')
        if message.get('type') not in FROM_RUNNER or not UuidText.is_valid(terminal_id):
            return
        if cache.get(cls._machine_key(terminal_id)) != str(machine_id):
            return
        if message['type'] == 'terminal_exit':
            cache.delete(cls._machine_key(terminal_id))
            TerminalSession.objects.filter(pk=terminal_id).update(
                ended_at=timezone.now(), exit_code=message.get('code'), error=str(message.get('error') or ''),
            )
        async_to_sync(get_channel_layer().group_send)(cls.group(terminal_id), {'type': 'terminal.event', 'event': message})

    @staticmethod
    def _to_runner(machine_id: str, message: dict) -> None:
        AgentChannel.send(machine_id, {'type': 'machine.terminal', 'message': message})

    @staticmethod
    def _machine_key(terminal_id: Any) -> str:
        return f'deployments:terminal:{terminal_id}:machine'
