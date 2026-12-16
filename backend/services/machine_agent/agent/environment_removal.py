"""`EnvironmentRemoval` — an environment taken off this server: one that moved to another infrastructure, its data kept;
or a branch taken down, its data gone with it."""

from __future__ import annotations

import asyncio
import logging
import shutil
from pathlib import Path

from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.stack_commands import StackCommands

__all__ = ['EnvironmentRemoval']

logger = logging.getLogger('agent')

DOWN_SECONDS = 5 * 60


class EnvironmentRemoval:
    """Its containers and networks stopped and removed with `docker compose down`, found by the project's name, or
    `docker stack rm` for one that ran across nodes. Its volumes and its folder stay, so its data is still on the
    server; given `folder`, they are removed too: the volumes Compose or the stack made, then the folder."""

    def __init__(self, name: str, outbox: Outbox, folder: Path | None = None) -> None:
        self._name = name
        self._outbox = outbox
        self._folder = folder

    async def run(self) -> None:
        error = ''
        try:
            is_stack = bool(await StackCommands.running(self._name))
            error = await self._run(self._command(is_stack))
            if not error and self._folder is not None:
                if is_stack:
                    error = await self._remove_stack_volumes()
                shutil.rmtree(self._folder, ignore_errors=True)
        except Exception as exc:
            logger.exception('Could not take %s off the server.', self._name)
            error = str(exc) or 'Docker could not run.'
        self._outbox.put({'type': 'environment_removed', 'name': self._name, 'ok': not error, 'error': error})

    def _command(self, is_stack: bool) -> list[str]:
        if is_stack:
            return StackCommands.remove(self._name)
        down = ['docker', 'compose', '-p', self._name, 'down', '--remove-orphans']
        return [*down, '--volumes'] if self._folder is not None else down

    async def _remove_stack_volumes(self) -> str:
        """The volumes the stack made on this server, once its services are gone."""
        error, listed = await self._output(StackCommands.volumes(self._name))
        volumes = listed.split()
        return error or (await self._run(['docker', 'volume', 'rm', *volumes]) if volumes else '')

    @classmethod
    async def _run(cls, command: list[str]) -> str:
        """What went wrong, empty when nothing did."""
        error, _ = await cls._output(command)
        return error

    @staticmethod
    async def _output(command: list[str]) -> tuple[str, str]:
        """What went wrong, empty when nothing did, and what it printed."""
        process = await asyncio.create_subprocess_exec(*command, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
        output, _ = await asyncio.wait_for(process.communicate(), DOWN_SECONDS)
        printed = output.decode('utf-8', 'replace')
        if process.returncode == 0:
            return '', printed
        return printed.strip()[-2000:] or f'Docker stopped with exit code {process.returncode}.', printed
