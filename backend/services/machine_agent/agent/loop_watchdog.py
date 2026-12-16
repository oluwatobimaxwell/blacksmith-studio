"""`LoopWatchdog` — the way back when the agent's event loop stops: a thread outside it that ends the process, so
Docker starts the agent again."""

from __future__ import annotations

import asyncio
import logging
import os
import threading
import time
from typing import Callable

__all__ = ['LoopWatchdog']

logger = logging.getLogger('agent')

#: How often the loop says it is alive.
BEAT_SECONDS = 5.0
#: How long the loop may go without saying so before the agent is started again.
STALL_SECONDS = 180.0


class LoopWatchdog:
    """The loop beats every few seconds; a thread of its own looks for the beat. Anything that holds the loop, a call
    that never returns or one that spins, stops the beat, and past `STALL_SECONDS` the thread logs it and ends the
    process. The agent runs with `--restart unless-stopped`, so Docker starts a fresh one: back within minutes,
    whatever held it, where before someone had to log in to the server."""

    def __init__(
        self, stall_seconds: float = STALL_SECONDS, beat_seconds: float = BEAT_SECONDS,
        clock: Callable[[], float] = time.monotonic, end: Callable[[int], None] = os._exit,
    ) -> None:
        self._stall = stall_seconds
        self._beat = beat_seconds
        self._clock = clock
        self._end = end
        self._last = clock()
        self._stopped = threading.Event()

    def start(self, loop: asyncio.AbstractEventLoop) -> None:
        """Beats on `loop`, and looks for the beat from a daemon thread, which ends with the process."""
        self._last = self._clock()
        loop.call_soon(self._beating, loop)
        threading.Thread(target=self._watching, name='loop-watchdog', daemon=True).start()

    def stop(self) -> None:
        self._stopped.set()

    def beat(self) -> None:
        self._last = self._clock()

    def is_stalled(self) -> bool:
        return self._clock() - self._last > self._stall

    def _beating(self, loop: asyncio.AbstractEventLoop) -> None:
        if self._stopped.is_set():
            return
        self.beat()
        loop.call_later(self._beat, self._beating, loop)

    def _watching(self) -> None:
        while not self._stopped.wait(self._beat):
            if self.is_stalled():
                logger.error('The agent has been stuck for %ss. Starting it again.', int(self._clock() - self._last))
                self._end(1)
                return
