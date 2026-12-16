"""`Agent` — joining once, then staying connected and running the deploys and commands sent, and leaving the machine when the
machine is removed."""

from __future__ import annotations

import asyncio
import logging
import socket
import time
from typing import Any

from services.machine_agent.agent.config import AgentConfig
from services.machine_agent.agent.container_terminals import ContainerTerminals
from services.machine_agent.agent.connection import Connection, Removed
from services.machine_agent.agent.deploys import Deploys
from services.machine_agent.agent.disk_space import DiskSpace
from services.machine_agent.agent.edge_router import EdgeRouter
from services.machine_agent.agent.joining import JoinRefused, Joining
from services.machine_agent.agent.loop_watchdog import LoopWatchdog
from services.machine_agent.agent.machine_containers import MachineContainers
from services.machine_agent.agent.machine_facts import MachineFacts
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.own_container import OwnContainer
from services.machine_agent.agent.public_address import PublicAddress
from services.machine_agent.agent.registry import Registry
from services.machine_agent.agent.runtime_logs import RuntimeLogs
from services.machine_agent.agent.self_update import SelfUpdate
from services.machine_agent.agent.secret_file import SecretFile
from services.machine_agent.agent.server_commands import ServerCommands
from services.machine_agent.agent.swarm import Swarm
from services.machine_agent.agent.swarm_membership import SwarmMembership

__all__ = ['Agent']

logger = logging.getLogger('agent')


class Agent:
    """`docker` serves the long calls, a terminal's stream among them; `reporting_docker`, the same Docker with a short
    timeout, serves the reports, so a Docker that stops answering cannot hold a report for ever."""

    def __init__(self, config: AgentConfig, docker: Any, reporting_docker: Any | None = None) -> None:
        self._config = config
        self._docker = docker
        reporting = reporting_docker or docker
        self._watchdog = LoopWatchdog()
        self._secret = SecretFile(config.data)
        self._machine = MachineFacts(reporting, config.docker_root)
        self._container = OwnContainer(docker)
        # Docker names a container's host after its id.
        self._containers = MachineContainers(reporting, own_id=socket.gethostname())
        self._router = EdgeRouter(docker, config.http_port, config.https_port)
        self._update = SelfUpdate(docker)
        self._swarm = Swarm(docker, config.node_address, PublicAddress().find)
        self._registry = Registry(docker, config.data)

    def run(self) -> None:
        secret = self._secret.read() or self._join()
        if not secret:
            return
        try:
            asyncio.run(self._connected(secret))
        except Removed:
            logger.info('This server was removed from its workspace. Taking Blacksmith Experience off it.')
            self._swarm.leave()
            self._secret.forget()
            self._container.remove()

    async def _connected(self, secret: str) -> None:
        self._watchdog.start(asyncio.get_running_loop())
        outbox = Outbox()
        self._deploys = Deploys(self._config.deploys, outbox, self._router, self._swarm, self._registry)
        self._membership = SwarmMembership(self._swarm, outbox, self._router)
        self._runtime = RuntimeLogs(outbox)
        self._commands = ServerCommands(self._config.deploys, outbox)
        self._terminals = ContainerTerminals(self._docker, outbox)
        self._disk = DiskSpace(self._docker, outbox)
        await Connection(
            self._config.socket_url, secret, self._report, self._config.report_seconds, outbox, self._received,
        ).keep()

    def _received(self, message: dict) -> None:
        """Following a running project's logs, running a command its people allowed, a terminal in one of its
        containers, its place in a swarm, its disk, updating itself between deploys, or anything about deploys."""
        kind = message.get('type')
        if kind == 'logs_follow':
            self._runtime.handle(message)
        elif kind == 'command':
            self._commands.handle(message)
        elif isinstance(kind, str) and kind.startswith('terminal_'):
            self._terminals.handle(message)
        elif isinstance(kind, str) and kind.startswith('swarm_'):
            self._membership.handle(message)
        elif isinstance(kind, str) and kind.startswith('disk_'):
            self._disk.handle(message)
        elif kind == 'update':
            self._update.handle(message, is_busy=self._deploys.is_busy)
        else:
            self._deploys.handle(message)

    def _join(self) -> str:
        """Once, with the token; tried again while we cannot be reached, as a machine just booted may not have a
        network yet."""
        wait = 2.0
        while True:
            try:
                joined = Joining(self._config.url).join(self._config.join_token, self._machine.facts())
                break
            except JoinRefused as refused:
                logger.error('Not linked: %s', refused)
                self._container.stop()
                return ''
            except OSError as exc:
                logger.info('Could not reach Blacksmith Experience to link (%s). Trying again in %ss.', exc, int(wait))
                time.sleep(wait)
                wait = min(wait * 2, 60.0)
        self._secret.write(joined['secret'])
        logger.info('Linked as "%s".', joined.get('name', 'this machine'))
        return joined['secret']

    def _report(self, full: bool) -> dict:
        return {
            **({'facts': self._machine.facts()} if full else {}),
            'usage': self._machine.usage(),
            'containers': self._containers.list(),
        }
