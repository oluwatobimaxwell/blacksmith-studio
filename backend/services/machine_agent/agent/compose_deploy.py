"""`ComposeDeploy` — one deploy: the commit's code, its variables, and `docker compose up`. `StackDeploy` changes the
last steps for an infrastructure of more than one node."""

from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path

from services.machine_agent.agent.deploy_failed import DeployFailed
from services.machine_agent.agent.staging_data_copy import StagingDataCopy
from services.machine_agent.agent.compose_override import ComposeOverride
from services.machine_agent.agent.deploy_layout import DeployLayout
from services.machine_agent.agent.deploy_log import DeployLog
from services.machine_agent.agent.edge_router import NETWORK, EdgeRouter
from services.machine_agent.agent.env_file import EnvFile
from services.machine_agent.agent.environment_override import EnvironmentOverride
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.source_archive import SourceArchive
from services.machine_agent.agent.stack_commands import StackCommands
from services.machine_agent.agent.taken_ports import TakenPorts
from services.machine_agent.agent.tuning_override import TuningOverride

__all__ = ['ComposeDeploy']

logger = logging.getLogger('agent')

UP_SECONDS = 30 * 60
FLUSH_SECONDS = 1.0
#: How many seconds a stack's networks get to go before Compose starts anyway.
NETWORK_GONE_TRIES = 60
#: A rebuild from scratch: no layer reused from the build cache, and every base image pulled again.
FROM_SCRATCH = ('--no-cache', '--pull')


class ComposeDeploy:
    """In `<deploys>/<name>/source`. The folder is at the same path on the server as in the agent's container, so a
    Compose file's bind mounts (`./data`) mean the same place to Docker."""

    def __init__(self, deploys: Path, message: dict, outbox: Outbox, router: EdgeRouter) -> None:
        self._message = message
        self._outbox = outbox
        self._router = router
        self._layout = DeployLayout(deploys, message['name'])
        commit = str(message.get('commit') or '')
        #: This commit's own folder of code; a deploy with no commit named gets one of its own.
        self._source = self._layout.release(commit[:12] or str(message['id']))
        self._override = ComposeOverride(self._layout.override)
        self._environment = EnvironmentOverride(self._layout.environment)
        #: What its deploy target sets over the Compose files: replicas, resources, rolling updates, a health wait.
        self._tuning = TuningOverride(self._layout.tuning, message.get('tuning'))
        self._log = DeployLog(outbox, message['id'], list(message.get('masked') or []))

    async def run(self) -> None:
        flushing = asyncio.create_task(self._log.flushing(FLUSH_SECONDS))
        error = ''
        try:
            await self._deploy()
        except DeployFailed as failed:
            error = str(failed)
        except asyncio.CancelledError:
            error = 'Stopped.'
        except Exception:
            logger.exception('Deploy %s failed.', self._message['id'])
            error = 'Something went wrong on the server while deploying. Its runner logs say what.'
        finally:
            flushing.cancel()
            if error:
                self._log.write(error)
            self._log.flush()
            self._outbox.put({'type': 'deploy_done', 'id': self._message['id'], 'ok': not error, 'error': error})

    async def _deploy(self) -> None:
        commit = self._message.get('commit') or ''
        self._stage('download')
        if self._source.is_dir():
            # Deployed before and kept: what still runs from it is left as it is.
            self._log.write(f'{commit[:7]} is on the server already.')
        else:
            self._log.write(f'Downloading {commit[:7]}…' if commit else 'Downloading the code…')
            try:
                await asyncio.to_thread(SourceArchive(self._message['source_url']).unpack, self._source)
            except OSError as exc:
                raise DeployFailed(f'Could not download the code: {exc}.') from exc
        sources = [self._compose_file(relative) for relative in self._compose_files()]
        files = list(sources)
        routes = list(self._message.get('web') or [])
        variables = dict(self._message.get('variables') or {})
        env = EnvFile(files[0].parent)
        env.write(variables)
        try:
            services = await self._services(sources)
            if routes:
                files.append(await self._routed(services, routes))
            if variables:
                self._environment.write(services, variables)
                files.append(self._environment.path)
            self._refuse_missing(self._tuning.services, services)
            files.extend(self._tuning.files(services))
            config = await self._config(files)
            if self._tuning.runs_several and self._on_one_server:
                self._refuse(TuningOverride.published_problem(config))
            if self._on_one_server:
                await self._refuse_taken_ports(config)
            built = self._built_services(config)
            files = await self._prepared(files, config, built)
            # One at a time: services that build from one folder, built at once, can trip over each other reading it
            # ("changes out of order"). Each after the first reuses what the one before cached, unless asked to rebuild
            # from scratch.
            from_scratch = FROM_SCRATCH if self._message.get('rebuild') else ()
            for service in built:
                self._stage('build', service)
                await self._compose(files, 'build', *from_scratch, service)
                await self._built(files, service)
            if self._message.get('copy_from'):
                self._stage('copy')
                await self._copied(files, config)
            self._stage('start')
            await self._start(files)
            self._layout.make_current(self._source)
        finally:
            env.remove()
            self._environment.remove()
            self._cleaned()
        hosts = ', '.join(f"https://{route['host']}" for route in routes)
        self._log.write(f'Deployed at {hosts}' if routes else 'Deployed.')

    async def _prepared(self, files: list[Path], config: dict, built: list[str]) -> list[Path]:
        """The files to build and start with, once the project as Compose reads it and the services it builds are
        known."""
        return files

    async def _built(self, files: list[Path], service: str) -> None:
        """After each service is built."""

    async def _copied(self, files: list[Path], config: dict) -> None:
        """Staging's volumes copied into its own before it starts, on this server; its own services stopped first, so
        copying again replaces what they wrote."""
        await self._compose(files, 'stop')
        await asyncio.to_thread(StagingDataCopy(str(self._message['copy_from']), config, self._log.write).on_server)

    async def _start(self, files: list[Path]) -> None:
        """`docker compose up`; one that ran as a stack before is taken down first, as it moves back to one node."""
        if await StackCommands.running(self._message['name']):
            await self._run(StackCommands.remove(self._message['name']), files[0].parent)
            await self._stack_networks_gone()
        waited = self._tuning.wait_seconds
        await self._compose(files, 'up', '-d', '--remove-orphans', *(('--wait', '--wait-timeout', str(waited)) if waited else ()))

    async def _stack_networks_gone(self) -> None:
        """Swarm takes a stack's networks away a moment after it says the stack is gone; Compose cannot make its own
        of the same name until it has."""
        for _ in range(NETWORK_GONE_TRIES):
            process = await asyncio.create_subprocess_exec(
                *StackCommands.networks(self._message['name']), stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
            )
            output, _ = await process.communicate()
            if not output.strip():
                return
            await asyncio.sleep(1)

    def _cleaned(self) -> None:
        """What the deploy wrote for itself only, taken away however it ended."""

    def _compose_files(self) -> list[str]:
        """Its Compose file, then those its deploy target lays over it, in order."""
        extra = self._message.get('compose_files')
        return [self._message['compose_file'], *(str(each) for each in extra if each)] if isinstance(extra, list) else [self._message['compose_file']]

    @staticmethod
    def _refuse(problem: str) -> None:
        if problem:
            raise DeployFailed(problem)

    async def _refuse_taken_ports(self, config: dict) -> None:
        """Stops before Docker does when a port it would open on the server is another project's already."""
        wanted = TakenPorts.published(config)
        if wanted:
            self._refuse(TakenPorts.problem(wanted, await TakenPorts.read(self._message['name'])))

    def _refuse_missing(self, names: list[str], services: list[str]) -> None:
        """Each of `names` a service of the Compose files, or the deploy stops naming those that are not."""
        missing = sorted({name for name in names if name not in services})
        if missing:
            raise DeployFailed(f"There is no service called {', '.join(missing)} in {self._message['compose_file']}.")

    async def _routed(self, services: list[str], routes: list[dict]) -> Path:
        """The router running, and the override routing each web service through it."""
        self._refuse_missing([route['service'] for route in routes], services)
        try:
            await asyncio.to_thread(self._router.ensure, self._routes_stacks)
        except Exception as exc:
            logger.exception('The router would not start.')
            raise DeployFailed('The router on this server would not start. Its runner logs say why.') from exc
        self._override.write(self._message['name'], routes, self._router_network)
        return self._override.path

    #: The network the router reaches web services on.
    _router_network = NETWORK
    #: Whether the router also reads Swarm's services.
    _routes_stacks = False
    #: Whether every service runs on this one server, so one port is one container's.
    _on_one_server = True

    async def _services(self, sources: list[Path]) -> list[str]:
        """The services the Compose files name, in their order."""
        return (await self._output(['config', '--services'], sources)).split()

    def _stage(self, stage: str, service: str = '') -> None:
        """Where the deploy has got to, said at once, ahead of the log's next batch: `download`, `build` of one
        service, or `start`."""
        self._log.flush()
        self._outbox.put({'type': 'deploy_stage', 'id': self._message['id'], 'stage': stage, 'service': service})

    @staticmethod
    def _built_services(config: dict) -> list[str]:
        """The services the Compose file builds rather than pulls, in its order."""
        services = config.get('services') or {}
        return [name for name, spec in services.items() if isinstance(spec, dict) and spec.get('build')]

    async def _config(self, files: list[Path]) -> dict:
        """The project as Docker Compose reads it, with our files over it and its variables filled in."""
        return json.loads(await self._output(['config', '--format', 'json'], files))

    def _compose_file(self, relative: str) -> Path:
        path = self._source / relative
        if not path.is_file():
            raise DeployFailed(f'There is no {relative} in this commit.')
        return path

    def _command(self, files: list[Path], *args: str) -> list[str]:
        named = [part for path in files for part in ('-f', str(path))]
        return ['docker', 'compose', '--progress', 'plain', '-p', self._message['name'], *named, *args]

    async def _output(self, args: list[str], files: list[Path]) -> str:
        """What a quick Compose command prints, kept out of the log. Its warnings, on stderr, are kept out of what it
        returns, which may be JSON."""
        process = await asyncio.create_subprocess_exec(
            *self._command(files, *args), cwd=files[0].parent,
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
        )
        try:
            output, errors = await process.communicate()
        except asyncio.CancelledError:
            await self._kill(process)
            raise
        if process.returncode != 0:
            said = (errors or output).decode('utf-8', 'replace').strip()
            raise DeployFailed(f'Docker Compose could not read the Compose file: {said}')
        return output.decode('utf-8', 'replace')

    async def _compose(self, files: list[Path], *args: str) -> None:
        await self._run(self._command(files, *args), files[0].parent)

    async def _run(self, command: list[str], cwd: Path, seconds: int = UP_SECONDS, late: str = '') -> None:
        """A long Docker command, its output in the log as it comes, stopped past `seconds` with `late` said."""
        self._log.write('$ ' + ' '.join(command))
        process = await asyncio.create_subprocess_exec(
            *command, cwd=cwd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
        )
        try:
            await asyncio.wait_for(self._read(process), seconds)
        except TimeoutError as exc:
            await self._kill(process)
            raise DeployFailed(late or f'Docker took longer than {UP_SECONDS // 60} minutes, so it was stopped.') from exc
        except asyncio.CancelledError:
            await self._kill(process)
            raise
        if process.returncode != 0:
            raise DeployFailed(f'Docker stopped with exit code {process.returncode}. Its log says why.')

    @staticmethod
    async def _kill(process: asyncio.subprocess.Process) -> None:
        """Docker Compose stopped where it is; what it already started stays as it is."""
        if process.returncode is None:
            process.kill()
            await process.wait()

    async def _read(self, process: asyncio.subprocess.Process) -> None:
        await self._log.take(process.stdout)
        await process.wait()
