"""`ContainerTerminals` — a shell inside one of a project's running containers, opened for a person in the browser and
streamed both ways while they type."""

from __future__ import annotations

import asyncio
import base64
import logging
import time
from typing import Any

from services.machine_agent.agent.deploy_rules import PROJECT_NAME
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.terminal import Terminal
from services.machine_agent.agent.terminal_refused import TerminalRefused

__all__ = ['ContainerTerminals']

logger = logging.getLogger('agent')

#: Open at once on this server, at most; another is refused until one closes.
MOST_OPEN = 5
#: Closed after this long with nothing typed, so a forgotten tab does not keep a shell open.
IDLE_SECONDS = 15 * 60


class ContainerTerminals:
    """`terminal_open` opens one, `terminal_input` and `terminal_resize` reach it, `terminal_close` ends it. Each says
    when it ends, whoever ended it."""

    def __init__(self, docker: Any, outbox: Outbox) -> None:
        self._api = docker.api
        self._outbox = outbox
        self._open: dict[str, Terminal] = {}
        self._idle_check: asyncio.Task | None = None

    def handle(self, message: dict) -> None:
        kind = message.get('type')
        terminal_id = str(message.get('id') or '')
        if not terminal_id:
            return
        if kind == 'terminal_open':
            asyncio.create_task(self._start(terminal_id, message))
            return
        terminal = self._open.get(terminal_id)
        if terminal is None:
            return
        if kind == 'terminal_input':
            data = base64.b64decode(str(message.get('data') or ''), validate=False)
            asyncio.create_task(terminal.write(data))
        elif kind == 'terminal_resize':
            asyncio.create_task(terminal.resize(int(message.get('cols') or 0), int(message.get('rows') or 0)))
        elif kind == 'terminal_close':
            terminal.close()

    async def _start(self, terminal_id: str, message: dict) -> None:
        project = str(message.get('project') or '')
        container = str(message.get('container') or '')
        try:
            if terminal_id in self._open:
                return
            if not PROJECT_NAME.match(project) or not container:
                raise TerminalRefused('This server could not read which container to open.')
            if len(self._open) >= MOST_OPEN:
                raise TerminalRefused(f'This server has {MOST_OPEN} terminals open already. Close one and try again.')
            terminal = Terminal(terminal_id, self._api, self._outbox)
            self._open[terminal_id] = terminal
            await terminal.open(project, container, int(message.get('cols') or 80), int(message.get('rows') or 24))
        except TerminalRefused as refused:
            self._open.pop(terminal_id, None)
            self._outbox.put({'type': 'terminal_exit', 'id': terminal_id, 'code': None, 'error': str(refused)})
            return
        except Exception:
            self._open.pop(terminal_id, None)
            logger.exception('Could not open terminal %s.', terminal_id)
            self._outbox.put({'type': 'terminal_exit', 'id': terminal_id, 'code': None, 'error': 'The server could not open a shell in that container.'})
            return
        self._outbox.put({'type': 'terminal_ready', 'id': terminal_id})
        self._watch_idle()
        task = asyncio.create_task(terminal.run())
        task.add_done_callback(lambda done: self._ended(terminal_id, done))

    def _ended(self, terminal_id: str, task: asyncio.Task) -> None:
        self._open.pop(terminal_id, None)
        if not task.cancelled() and task.exception():
            logger.error('Terminal %s ended badly.', terminal_id, exc_info=task.exception())

    def _watch_idle(self) -> None:
        if self._idle_check is None or self._idle_check.done():
            self._idle_check = asyncio.create_task(self._closing_idle())

    async def _closing_idle(self) -> None:
        while self._open:
            await asyncio.sleep(60)
            now = time.monotonic()
            for terminal in list(self._open.values()):
                if now - terminal.last_input > IDLE_SECONDS:
                    terminal.close()
