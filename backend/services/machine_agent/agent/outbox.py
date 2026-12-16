"""`Outbox` — what the agent has to tell us, kept until a connection takes it."""

from __future__ import annotations

import asyncio
from collections import deque

__all__ = ['Outbox']


class Outbox:
    """A deploy goes on while the connection drops and comes back, so what it says waits here, oldest first. Past
    `limit` the oldest are let go."""

    def __init__(self, limit: int = 2000) -> None:
        self._items: deque[dict] = deque(maxlen=limit)
        self._ready = asyncio.Event()

    def put(self, message: dict) -> None:
        self._items.append(message)
        self._ready.set()

    def put_back(self, message: dict) -> None:
        """One a connection took but could not send: first again."""
        self._items.appendleft(message)
        self._ready.set()

    async def take(self) -> dict:
        while not self._items:
            self._ready.clear()
            await self._ready.wait()
        return self._items.popleft()
