"""`MachineAgentConsumer` — the connection a linked machine's agent keeps open to us, at `/ws/machines/agent/`."""

from __future__ import annotations

import logging
from typing import Any

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from utils.client_ip import forwarded_ip

from apps.deployments.services import (
    ComposeDeploys, ContainerTerminals, DeploymentProgress, EnvironmentMoves, RuntimeEvents, RuntimeLogs, ServerCommands,
    ServicePlacements,
)

from apps.machines.services import AgentChannel, MachineDisk, MachinePresence, MainHandover, SwarmMembership

__all__ = ['MachineAgentConsumer']

logger = logging.getLogger(__name__)

#: Closed with this when the secret is unknown: the machine was removed, so the agent takes itself off.
UNKNOWN = 4401

#: What the agent says, and who takes it, in turn.
RECEIVED = {
    'report': (MachinePresence.report, RuntimeEvents.reported),
    'deploy_log': (DeploymentProgress.log,),
    'deploy_stage': (DeploymentProgress.stage,),
    'deploy_done': (DeploymentProgress.finish,),
    'runtime_log': (RuntimeLogs.receive,),
    'command_output': (ServerCommands.output,),
    'command_done': (ServerCommands.finish,),
    'terminal_ready': (ContainerTerminals.receive,),
    'terminal_output': (ContainerTerminals.receive,),
    'terminal_exit': (ContainerTerminals.receive,),
    'environment_removed': (EnvironmentMoves.removed,),
    'swarm_ready': (SwarmMembership.ready,),
    'swarm_joined': (SwarmMembership.joined,),
    'swarm_roles_set': (SwarmMembership.roles_set,),
    'swarm_moved': (ServicePlacements.moved,),
    'swarm_handed_over': (MainHandover.finished,),
    'disk_surveyed': (MachineDisk.surveyed,),
    'disk_cleaned': (MachineDisk.cleaned,),
    'disk_failed': (MachineDisk.failed,),
}


class MachineAgentConsumer(AsyncJsonWebsocketConsumer):
    """The agent dials out, so nothing on the customer's network is opened. It says what the machine is and uses
    every few seconds; we send it deploys and the commands its people allow, and it says how they go; we tell it when it has been removed."""

    machine_id: str = ''

    async def connect(self) -> None:
        machine = await database_sync_to_async(MachinePresence.authenticate)(self._secret())
        if machine is None:
            await self.close(code=UNKNOWN)
            return
        self.machine_id = str(machine.pk)
        await self.channel_layer.group_add(AgentChannel.group(self.machine_id), self.channel_name)
        await self.accept()
        await database_sync_to_async(MachinePresence.arrived)(self.machine_id, self._address())
        await self.send_json({'type': 'welcome', 'machine': self.machine_id})
        for instructions in await database_sync_to_async(ComposeDeploys.unfinished)(self.machine_id):
            await self.send_json({'type': 'deploy', **instructions})
        for removal in await database_sync_to_async(EnvironmentMoves.pending)(self.machine_id):
            await self.send_json({'type': 'environment_remove', **removal})

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        if not isinstance(content, dict):
            return
        handlers = RECEIVED.get(content.get('type'), ())
        if handlers:
            await database_sync_to_async(self._take)(handlers, content)

    async def disconnect(self, code: int) -> None:
        if not self.machine_id:
            return
        await self.channel_layer.group_discard(AgentChannel.group(self.machine_id), self.channel_name)
        await database_sync_to_async(self._gone)()

    async def machine_deploy(self, event: dict) -> None:
        await self.send_json({'type': 'deploy', **event['deploy']})

    async def machine_logs_follow(self, event: dict) -> None:
        await self.send_json({'type': 'logs_follow', **event['follow']})

    async def machine_command(self, event: dict) -> None:
        await self.send_json({'type': 'command', **event['command']})

    async def machine_terminal(self, event: dict) -> None:
        await self.send_json(event['message'])

    async def machine_update(self, event: dict) -> None:
        await self.send_json({'type': 'update', 'image': event['image']})

    async def machine_stop_deploy(self, event: dict) -> None:
        await self.send_json({'type': 'deploy_stop', 'id': event['id']})

    async def machine_environment_remove(self, event: dict) -> None:
        await self.send_json({**{key: value for key, value in event.items() if key != 'type'}, 'type': 'environment_remove'})

    async def machine_swarm(self, event: dict) -> None:
        await self.send_json(event['message'])

    async def machine_disk(self, event: dict) -> None:
        await self.send_json(event['message'])

    async def machine_removed(self, event: dict) -> None:
        await self.send_json({'type': 'removed'})
        await self.close(code=UNKNOWN)

    def _take(self, handlers: tuple, content: dict) -> None:
        """Each handler in turn, in one hop to the database's thread."""
        for handler in handlers:
            handler(self.machine_id, content)

    def _gone(self) -> None:
        MachinePresence.gone(self.machine_id)
        RuntimeEvents.reported(self.machine_id)

    def _address(self) -> str | None:
        """Where the connection comes from, behind our proxy as for any request."""
        headers = dict(self.scope.get('headers', []))
        remote = (self.scope.get('client') or [None])[0]
        return forwarded_ip(headers.get(b'x-forwarded-for', b'').decode('latin-1'), remote)

    def _secret(self) -> str:
        """`Authorization: Bearer <secret>`: a header, not the URL, which proxies log."""
        for name, value in self.scope.get('headers', []):
            if name == b'authorization':
                kind, _, secret = value.decode('latin-1').partition(' ')
                return secret.strip() if kind.lower() == 'bearer' else ''
        return ''
