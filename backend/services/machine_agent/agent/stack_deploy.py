"""`StackDeploy` — one deploy to an infrastructure of more than one node: built here, pushed to its registry, and run
across the nodes with `docker stack deploy`."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

from services.machine_agent.agent.compose_deploy import UP_SECONDS, ComposeDeploy
from services.machine_agent.agent.deploy_failed import DeployFailed
from services.machine_agent.agent.edge_router import MESH, EdgeRouter
from services.machine_agent.agent.image_override import ImageOverride
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.private_text import PrivateText
from services.machine_agent.agent.registry import USER, Registry
from services.machine_agent.agent.stack_commands import StackCommands
from services.machine_agent.agent.stack_file import StackFile
from services.machine_agent.agent.staging_data_copy import StagingDataCopy
from services.machine_agent.agent.swarm import Swarm

__all__ = ['StackDeploy']

#: The router asks Let's Encrypt for the registry's certificate the first time: a login waits for it.
LOGIN_TRIES = 12
LOGIN_WAIT_SECONDS = 10.0


class StackDeploy(ComposeDeploy):
    """On the first manager, where the code is unpacked as for one node. The same Compose file: what Swarm cannot use
    is left out and named in the log, and what it cannot run refuses the deploy before anything is built."""

    _router_network = MESH
    _routes_stacks = True
    _on_one_server = False

    def __init__(self, deploys: Path, message: dict, outbox: Outbox, router: EdgeRouter, swarm: Swarm, registry: Registry) -> None:
        super().__init__(deploys, message, outbox, router)
        self._swarm = swarm
        self._registry = registry
        self._images = ImageOverride(self._layout.images)
        self._node_id = ''

    async def _routed(self, compose: Path, routes: list[dict]) -> Path:
        await self._joined()
        return await super()._routed(compose, routes)

    async def _prepared(self, files: list[Path], config: dict, built: list[str]) -> list[Path]:
        await self._joined()
        problem = StackFile(config, self._node_id).problem()
        if problem:
            raise DeployFailed(problem)
        if not built:
            return files
        host = str(self._message.get('registry') or '')
        if not host:
            raise DeployFailed('This deploy has nowhere to keep the images it builds. Deploy again.')
        await asyncio.to_thread(self._router.ensure, True)
        await asyncio.to_thread(self._registry.ensure, host, self._node_id)
        await self._login(host)
        self._images.write(host, self._message['name'], built, str(self._message.get('commit') or ''))
        return [*files, self._images.path]

    async def _built(self, files: list[Path], service: str) -> None:
        await self._compose(files, 'push', service)

    async def _copied(self, files: list[Path], config: dict) -> None:
        """Staging's volumes copied node to node, each to where the branch's service using it is placed; its own
        services scaled to none first, which its stack deploy sets back."""
        await self._joined()
        own = await StackCommands.running(self._message['name'])
        if own:
            await self._run(['docker', 'service', 'scale', '--detach=false', *(f'{name}=0' for name in own)], files[0].parent)
        copy = StagingDataCopy(str(self._message['copy_from']), config, self._log.write)
        await asyncio.to_thread(copy.across_swarm, self._placements(), self._node_id)

    async def _start(self, files: list[Path]) -> None:
        stack = StackFile(await self._config(files), self._node_id, self._placements())
        ignored = stack.ignored()
        if ignored:
            self._log.write('Swarm does not use these, so they were left out: ' + '; '.join(ignored))
        PrivateText.write(self._layout.stack, json.dumps(stack.stack(), indent=2))
        if not await StackCommands.running(self._message['name']):
            # It ran on one node before: its containers make way, and its volumes, named alike, carry its data on.
            await self._compose(files, 'down', '--remove-orphans')
        waited = self._tuning.wait_seconds
        await self._run(
            ['docker', 'stack', 'deploy', '--detach=false', '--quiet', '--with-registry-auth', '--prune', '-c', str(self._layout.stack), self._message['name']],
            files[0].parent,
            seconds=waited or UP_SECONDS,
            late=f'Its services were not running within {waited} seconds, so the deploy was stopped.' if waited else '',
        )

    def _cleaned(self) -> None:
        self._layout.stack.unlink(missing_ok=True)

    def _placements(self) -> dict[str, str]:
        """The node each service with data runs on, where one was picked other than the main."""
        given = self._message.get('placements')
        return {str(name): str(node) for name, node in given.items() if node} if isinstance(given, dict) else {}

    async def _joined(self) -> None:
        """The swarm made, this server its manager, the first time a deploy needs it."""
        if not self._node_id:
            self._node_id = (await asyncio.to_thread(self._swarm.ensure))['node_id']

    async def _login(self, host: str) -> None:
        for _ in range(LOGIN_TRIES):
            process = await asyncio.create_subprocess_exec(
                'docker', 'login', host, '--username', USER, '--password-stdin',
                stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
            )
            await process.communicate(self._registry.password.encode())
            if process.returncode == 0:
                return
            await asyncio.sleep(LOGIN_WAIT_SECONDS)
        raise DeployFailed(f'The image registry at {host} did not answer over HTTPS. Check that ports 80 and 443 are open on the manager.')
