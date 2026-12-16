"""`LogFollow` — one running project's logs, followed until nobody has asked for them for a while."""

from __future__ import annotations

import asyncio
import time

from services.machine_agent.agent.deploy_log import DeployLog
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.stack_commands import StackCommands

__all__ = ['LogFollow']

FLUSH_SECONDS = 1.0


class LogFollow:
    def __init__(self, outbox: Outbox, deploy_id: str, name: str, masked: list[str]) -> None:
        self._name = name
        self._log = DeployLog(outbox, deploy_id, masked, kind='runtime_log', limit=None)
        self.deadline = 0.0

    def extend(self, seconds: float) -> None:
        self.deadline = max(self.deadline, time.monotonic() + seconds)

    async def run(self, tail: int) -> None:
        """`docker compose logs --follow` for the project, or `docker service logs --follow` for each service of a
        stack, which reads every node's; its lines sent every second, until the deadline passes or nothing is left
        to follow."""
        processes = [
            await asyncio.create_subprocess_exec(*command, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
            for command in await self._commands(tail)
        ]
        reading = [asyncio.create_task(self._log.take(process.stdout)) for process in processes]
        try:
            while time.monotonic() < self.deadline and reading and not all(each.done() for each in reading):
                await asyncio.sleep(FLUSH_SECONDS)
                self._log.flush()
        finally:
            for each in reading:
                each.cancel()
            for process in processes:
                if process.returncode is None:
                    process.kill()
                    await process.wait()
            self._log.flush()

    async def _commands(self, tail: int) -> list[list[str]]:
        services = await StackCommands.running(self._name)
        if not services:
            return [['docker', 'compose', '-p', self._name, 'logs', '--follow', '--timestamps', '--no-color', '--tail', str(tail)]]
        return [
            ['docker', 'service', 'logs', '--follow', '--timestamps', '--no-task-ids', '--tail', str(tail), service]
            for service in services
        ]
