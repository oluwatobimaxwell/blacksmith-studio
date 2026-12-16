"""`Terminal` — one shell in a project's container: Docker's exec with a terminal, read as the shell prints and written as
the person types."""

from __future__ import annotations

import asyncio
import base64
import logging
import socket
import time
from typing import Any

from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.project_labels import COMPOSE_LABEL, STACK_LABEL
from services.machine_agent.agent.terminal_refused import TerminalRefused

__all__ = ['Terminal']

logger = logging.getLogger('agent')

#: What it prints is sent at most this often, together, rather than a message a byte.
FLUSH_SECONDS = 0.03
CHUNK = 16 * 1024
#: The shell it starts: bash where the image has it, else sh.
SHELL = 'if command -v bash >/dev/null 2>&1; then exec bash; else exec sh; fi'
#: Where a container says whose it is: a Compose project's, or a stack's when it runs across nodes.
PROJECT_LABELS = (COMPOSE_LABEL, STACK_LABEL)


class Terminal:
    """One shell: Docker's exec with a terminal, its socket read as the shell prints and written as the person types."""

    def __init__(self, terminal_id: str, api: Any, outbox: Outbox) -> None:
        self.id = terminal_id
        self._api = api
        self._outbox = outbox
        self._exec_id = ''
        self._socket: Any = None
        self._buffer = bytearray()
        self.last_input = time.monotonic()

    async def open(self, project: str, container: str, cols: int, rows: int) -> None:
        """Only a running container of this project, by its Compose or stack label: never another project's, nor the
        runner."""
        details = await asyncio.to_thread(self._inspect, container)
        labels = (details.get('Config') or {}).get('Labels') or {}
        if project not in (labels.get(label) for label in PROJECT_LABELS):
            raise TerminalRefused('That container is not one of this project\'s.')
        if not (details.get('State') or {}).get('Running'):
            raise TerminalRefused('That container is not running, so there is no shell to open.')
        created = await asyncio.to_thread(
            self._api.exec_create, details['Id'], ['sh', '-c', SHELL], stdin=True, tty=True, environment={'TERM': 'xterm-256color'},
        )
        self._exec_id = created['Id']
        started = await asyncio.to_thread(self._api.exec_start, self._exec_id, socket=True, tty=True)
        self._socket = getattr(started, '_sock', started)
        self._socket.setblocking(False)
        await self.resize(cols, rows)

    def _inspect(self, container: str) -> dict:
        try:
            return self._api.inspect_container(container)
        except Exception as exc:
            raise TerminalRefused('That container is not on this server any more.') from exc

    async def run(self) -> None:
        """Reads until the shell ends or the socket closes, sending what it printed in small batches, then how it ended."""
        loop = asyncio.get_running_loop()
        flushing = asyncio.create_task(self._flushing())
        try:
            while True:
                data = await loop.sock_recv(self._socket, CHUNK)
                if not data:
                    break
                self._buffer.extend(data)
        except OSError:
            pass
        finally:
            flushing.cancel()
            self._flush()
            self._socket.close()
            self._outbox.put({'type': 'terminal_exit', 'id': self.id, 'code': await asyncio.to_thread(self._exit_code)})

    async def _flushing(self) -> None:
        while True:
            await asyncio.sleep(FLUSH_SECONDS)
            self._flush()

    def _flush(self) -> None:
        if not self._buffer:
            return
        self._outbox.put({'type': 'terminal_output', 'id': self.id, 'data': base64.b64encode(bytes(self._buffer)).decode('ascii')})
        self._buffer.clear()

    def _exit_code(self) -> int | None:
        try:
            return self._api.exec_inspect(self._exec_id).get('ExitCode') if self._exec_id else None
        except Exception:
            return None

    async def write(self, data: bytes) -> None:
        self.last_input = time.monotonic()
        if self._socket is not None and data:
            await asyncio.get_running_loop().sock_sendall(self._socket, data)

    async def resize(self, cols: int, rows: int) -> None:
        if self._exec_id and cols > 0 and rows > 0:
            try:
                await asyncio.to_thread(self._api.exec_resize, self._exec_id, height=rows, width=cols)
            except Exception:
                logger.info('Could not resize terminal %s.', self.id)

    def close(self) -> None:
        """Closing the socket hangs up on the shell, which ends it."""
        if self._socket is None:
            return
        # Shut, not closed: that wakes the read waiting on it, which then ends the shell and closes the socket itself.
        # Closed here, the read would never hear of it.
        try:
            self._socket.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
