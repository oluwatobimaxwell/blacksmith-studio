"""`Capacity` — whether this node can take another sandbox.

Docker does not answer this question for you. `mem_limit` is a
ceiling, not a reservation: a hundred containers each capped at 4GB
will all start happily on a 16GB machine and then be killed one by one
as they reach for memory that was never there. Nothing refuses at the
door.

So the door is here. A sandbox is a CPU and two gigabytes for
several minutes (`config.CPUS`, `config.MEMORY_MB`), and the honest answer to "can we take one more" is
arithmetic against what the node actually has — asked of the daemon
rather than assumed, because the launcher does not know what it is
running on.

Refusing is the whole point, and refusing well matters: a caller told
"at capacity" waits and comes back, where a caller handed a container
the node cannot feed watches an agent die halfway through a run with
no explanation that names memory.
"""
from __future__ import annotations

import logging
import os
from typing import Any

from services.launcher.server.config import config

logger = logging.getLogger(__name__)

__all__ = ['Capacity']

#: How much of the node a sandbox may ever occupy, all together.
#:
#: Not all of it: this machine is also running the thing that asked,
#: a database, a queue and whatever else. Sixty per cent leaves the
#: rest of the stack room to keep working while sandboxes are busy,
#: which is the difference between a full node and a broken one.
DEFAULT_HEADROOM = 0.6

#: An operator's override. A number beats a derivation whenever
#: somebody knows something the arithmetic does not.
LIMIT_VAR = 'MAX_SANDBOXES'
HEADROOM_VAR = 'SANDBOX_HEADROOM'


class Capacity:
    def __init__(self, client: Any = None) -> None:
        self._client = client
        self._limit: int | None = None

    def has_room(self, running: int) -> bool:
        return running < self.limit()

    def limit(self) -> int:
        """How many sandboxes this node will hold at once.

        Worked out once and kept: the node's memory does not change
        while the process is up, and asking the daemon on every
        create would put a round trip in front of every run.
        """
        if self._limit is None:
            self._limit = self._explicit() or self._derived()
            logger.info('launcher: capacity is %s sandbox(es)', self._limit)
        return self._limit

    # ── where the number comes from ────────────────────────────────

    @staticmethod
    def _explicit() -> int:
        try:
            return max(0, int(os.environ.get(LIMIT_VAR, '') or 0))
        except ValueError:
            logger.warning('launcher: %s is not a number, ignoring', LIMIT_VAR)
            return 0

    def _derived(self) -> int:
        """From what the node has, minus room for everything else.

        Falls back to one rather than to none when the daemon will not
        say. One sandbox at a time is slow; zero is a feature that
        silently never runs, and the second is much harder to notice.
        """
        try:
            total_mb = int(self._info().get('MemTotal', 0)) // (1024 * 1024)
        except Exception as exc:
            logger.warning(
                'launcher: could not read node memory (%s), allowing one',
                exc,
            )
            return 1
        if total_mb <= 0:
            return 1
        return max(1, int(total_mb * self._headroom()) // config.MEMORY_MB)

    @staticmethod
    def _headroom() -> float:
        try:
            value = float(os.environ.get(HEADROOM_VAR, '') or DEFAULT_HEADROOM)
        except ValueError:
            return DEFAULT_HEADROOM
        return value if 0 < value <= 1 else DEFAULT_HEADROOM

    def _info(self) -> dict:
        if self._client is None:
            import docker

            self._client = docker.from_env()
        return self._client.info()
