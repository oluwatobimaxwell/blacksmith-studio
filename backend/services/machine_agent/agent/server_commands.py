"""`ServerCommands` — the shell commands a project's people allowed a teammate to run on this server."""

from __future__ import annotations

import asyncio
import logging
import os
import re
import signal
from pathlib import Path

from services.machine_agent.agent.deploy_layout import DeployLayout
from services.machine_agent.agent.deploy_log import DeployLog
from services.machine_agent.agent.deploy_rules import PROJECT_NAME, DeployRules
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.project_labels import STACK_LABEL

__all__ = ['ServerCommands']

logger = logging.getLogger('agent')

#: However long we are told it may run, at most.
MOST_SECONDS = 600
#: Past this the rest of its output is not sent; the command itself goes on.
OUTPUT_CHARS = 200_000
CONTAINER_NAME = re.compile(r'^[A-Za-z0-9][A-Za-z0-9_.-]{0,254}$')


class ServerCommands:
    """Each runs with `sh` in this container, which has Docker, beside the project's deployed code: in its folder,
    with Compose pointed at its project and files. Given a container, of the project's stack across servers, it runs
    inside that instead. What it prints is sent in batches, secrets masked: nobody reads it before it ends."""

    def __init__(self, deploys: Path, outbox: Outbox) -> None:
        self._deploys = deploys
        self._outbox = outbox
        #: Sent again after a reconnect, a command must not run twice.
        self._seen: set[str] = set()

    def handle(self, message: dict) -> None:
        command_id = str(message.get('id') or '')
        if not command_id or command_id in self._seen:
            return
        self._seen.add(command_id)
        name = str(message.get('name') or '')
        compose_file = str(message.get('compose_file') or '')
        container = str(message.get('container') or '')
        unreadable = DeployRules.compose_file_problem(compose_file) if not container else not CONTAINER_NAME.match(container)
        if not PROJECT_NAME.match(name) or unreadable:
            self._done(command_id, None, error='This server could not read the command.')
            return
        task = asyncio.create_task(self._run(command_id, message, name, compose_file))
        task.add_done_callback(lambda done: self._ended(command_id, done))

    async def _run(self, command_id: str, message: dict, name: str, compose_file: str) -> None:
        log = DeployLog(self._outbox, command_id, list(message.get('masked') or []), kind='command_output', limit=OUTPUT_CHARS)
        seconds = min(float(message.get('seconds') or MOST_SECONDS), MOST_SECONDS)
        layout = DeployLayout(self._deploys, name)
        container = str(message.get('container') or '')
        script = ['sh', '-c', str(message.get('command') or '')]
        if container and await self._stack_of(container) != name:
            self._done(command_id, None, error='That container is not part of the project any more, so the command did not run.')
            return
        process = await asyncio.create_subprocess_exec(
            *(['docker', 'exec', container, *script] if container else script),
            cwd=None if container else (layout.source if layout.source.is_dir() else self._deploys),
            env={**os.environ, **({} if container else self._compose_env(layout, name, compose_file))},
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
            # Its own process group, so stopping it stops what it started too.
            start_new_session=True,
        )
        timed_out = False
        try:
            await asyncio.wait_for(self._read(process, log), seconds)
        except TimeoutError:
            timed_out = True
            await self._kill(process)
        finally:
            log.flush()
        self._done(command_id, process.returncode, timed_out=timed_out)

    @staticmethod
    def _compose_env(layout: DeployLayout, name: str, compose_file: str) -> dict[str, str]:
        """Compose pointed at the project as its last deploy ran it: its name, its file, and the override that routes
        its web services."""
        if not layout.source.is_dir():
            return {'COMPOSE_PROJECT_NAME': name}
        files = [layout.source / compose_file, layout.override]
        return {
            'COMPOSE_PROJECT_NAME': name,
            'COMPOSE_FILE': os.pathsep.join(str(path) for path in files if path.is_file()),
        }

    @staticmethod
    async def _stack_of(container: str) -> str:
        """The stack a container on this server is part of, or nothing."""
        process = await asyncio.create_subprocess_exec(
            'docker', 'inspect', '--format', f'{{{{index .Config.Labels "{STACK_LABEL}"}}}}', container,
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
        )
        out, _ = await process.communicate()
        return out.decode().strip() if process.returncode == 0 else ''

    @staticmethod
    async def _read(process: asyncio.subprocess.Process, log: DeployLog) -> None:
        await log.take(process.stdout)
        await process.wait()

    @staticmethod
    async def _kill(process: asyncio.subprocess.Process) -> None:
        if process.returncode is None:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            await process.wait()

    def _done(self, command_id: str, exit_code: int | None, *, timed_out: bool = False, error: str = '') -> None:
        self._outbox.put({
            'type': 'command_done', 'id': command_id, 'exit_code': exit_code, 'timed_out': timed_out, 'error': error,
        })

    def _ended(self, command_id: str, task: asyncio.Task) -> None:
        if not task.cancelled() and task.exception():
            logger.error('Could not run command %s.', command_id, exc_info=task.exception())
            self._done(command_id, None, error='Something went wrong on the server while running it. Its runner logs say what.')
