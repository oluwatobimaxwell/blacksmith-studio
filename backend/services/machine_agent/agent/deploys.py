"""`Deploys` — the deploys we send the agent, run alongside its reporting, one at a time per project, and stopped when
we say; and a project that moved elsewhere, taken off, in its turn too. One to an infrastructure of several nodes runs
as a stack."""

from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from pathlib import Path

from services.machine_agent.agent.compose_deploy import ComposeDeploy
from services.machine_agent.agent.deploy_layout import DeployLayout
from services.machine_agent.agent.deploy_rules import DeployRules
from services.machine_agent.agent.edge_router import EdgeRouter
from services.machine_agent.agent.environment_removal import EnvironmentRemoval
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.registry import Registry
from services.machine_agent.agent.stack_deploy import StackDeploy
from services.machine_agent.agent.swarm import Swarm

__all__ = ['Deploys']

logger = logging.getLogger('agent')


class Deploys:
    def __init__(self, folder: Path, outbox: Outbox, router: EdgeRouter, swarm: Swarm, registry: Registry) -> None:
        self._folder = folder
        self._outbox = outbox
        self._router = router
        self._swarm = swarm
        self._registry = registry
        self._locks: defaultdict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
        #: By deploy id, waiting their turn or running.
        self._running: dict[str, asyncio.Task] = {}
        #: Deploys sent again after a reconnect are ones it may already have.
        self._seen: set[str] = set()

    @property
    def is_busy(self) -> bool:
        """Whether a deploy is running or waiting its turn."""
        return bool(self._running)

    def handle(self, message: dict) -> None:
        if message.get('type') == 'deploy_stop':
            self._stop(str(message.get('id') or ''))
            return
        if message.get('type') == 'environment_remove':
            self._remove(str(message.get('name') or ''), purge=message.get('purge') is True)
            return
        if message.get('type') != 'deploy' or message.get('id') in self._seen:
            return
        self._seen.add(message.get('id'))
        problem = self._problem(message)
        if problem:
            self._outbox.put({'type': 'deploy_done', 'id': message.get('id'), 'ok': False, 'error': problem})
            return
        deploy_id = str(message.get('id'))
        task = asyncio.create_task(self._run(message))
        self._running[deploy_id] = task
        task.add_done_callback(lambda _: self._running.pop(deploy_id, None))

    def _remove(self, name: str, *, purge: bool) -> None:
        """After any deploy of the same project still running here; with `purge`, its data and folder too. A name that
        is not one is refused."""
        problem = DeployRules.name_problem(name)
        if problem:
            self._outbox.put({'type': 'environment_removed', 'name': name, 'ok': False, 'error': problem})
            return
        asyncio.create_task(self._removed(name, purge=purge))

    async def _removed(self, name: str, *, purge: bool) -> None:
        async with self._locks[name]:
            await EnvironmentRemoval(name, self._outbox, DeployLayout(self._folder, name).folder if purge else None).run()

    def _stop(self, deploy_id: str) -> None:
        """Dropped if it is still waiting its turn; Docker Compose stopped if it is running. Never run if it comes later."""
        self._seen.add(deploy_id)
        task = self._running.get(deploy_id)
        if task:
            task.cancel()

    @staticmethod
    def _problem(message: dict) -> str:
        """What is wrong with a deploy, or nothing. One the agent cannot read at all fails on its own: it must never
        stop the agent, which would be sent it again on reconnecting."""
        try:
            problem = DeployRules.problem(str(message.get('name') or ''), str(message.get('compose_file') or ''))
            if not problem and message.get('web'):
                problem = DeployRules.routes_problem(list(message['web']))
            for extra in list(message.get('compose_files') or []):
                problem = problem or DeployRules.compose_file_problem(str(extra))
            if message.get('copy_from'):
                problem = problem or DeployRules.name_problem(str(message['copy_from']))
            return problem
        except Exception:
            logger.exception('Could not read deploy %s.', message.get('id'))
            return 'This server could not read the deploy. Its runner may be out of date: run the link command again.'

    async def _run(self, message: dict) -> None:
        async with self._locks[message['name']]:
            if message.get('mode') == 'swarm':
                await StackDeploy(self._folder, message, self._outbox, self._router, self._swarm, self._registry).run()
            else:
                await ComposeDeploy(self._folder, message, self._outbox, self._router).run()
