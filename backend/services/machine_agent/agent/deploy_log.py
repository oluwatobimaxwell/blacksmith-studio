"""`DeployLog` — what a project prints, sent to us in batches with secret values masked: a deploy's output, or its
logs as it runs."""

from __future__ import annotations

import asyncio

from services.machine_agent.agent.outbox import Outbox

__all__ = ['DeployLog']

MASK = '••••••'
#: Values shorter than this are not masked: they would hide ordinary words in the log.
SHORTEST_MASKED = 4
BATCH_LINES = 200
#: Past this the rest is not sent; the deploy itself goes on.
LIMIT_CHARS = 2_000_000


class DeployLog:
    def __init__(
        self, outbox: Outbox, deploy_id: str, masked: list[str], *, kind: str = 'deploy_log', limit: int | None = LIMIT_CHARS,
    ) -> None:
        """Sent as `kind` messages. Past `limit` characters the rest is not sent; none for logs followed for a while."""
        self._outbox = outbox
        self._id = deploy_id
        self._kind = kind
        self._limit = limit
        self._masked = sorted((value for value in masked if len(value) >= SHORTEST_MASKED), key=len, reverse=True)
        self._pending: list[str] = []
        self._sent = 0
        self._cut = False

    def write(self, line: str) -> None:
        if self._cut:
            return
        for value in self._masked:
            line = line.replace(value, MASK)
        if self._limit is not None and self._sent + len(line) > self._limit:
            self._cut = True
            line = 'The rest of the log is too long to keep.'
        self._sent += len(line)
        self._pending.append(line)
        if len(self._pending) >= BATCH_LINES:
            self.flush()

    def flush(self) -> None:
        if self._pending:
            self._outbox.put({'type': self._kind, 'id': self._id, 'lines': self._pending})
            self._pending = []

    async def take(self, stream: asyncio.StreamReader) -> None:
        """Every line a process prints, until it closes its output."""
        async for raw in stream:
            self.write(raw.decode('utf-8', 'replace').rstrip('\n'))

    async def flushing(self, seconds: float = 1.0) -> None:
        """Sent every `seconds`, however few lines there are, until cancelled."""
        while True:
            await asyncio.sleep(seconds)
            self.flush()
