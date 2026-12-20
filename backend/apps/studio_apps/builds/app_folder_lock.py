"""`AppFolderLock` — one save or bring-in at a time of one app's folder in one chat's sandbox: a turn's save and a hand
save would otherwise pack, merge and mark the same folder under each other."""

from __future__ import annotations

import time
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

from services.developer.checkout_lock import CheckoutLock

__all__ = ['AppFolderLock']

#: Longer than a bring-in or a save takes, so it only expires under a worker that was killed.
TTL_SECONDS = 300
#: How long a save waits for the one before it: under a hand save's time limit.
WAIT_SECONDS = 10.0
#: How often it asks again while it waits.
POLL_SECONDS = 0.2


class AppFolderLock(CheckoutLock):
    KEY_TEMPLATE = 'studio_apps:folder:{project_id}'

    def __init__(self, session_id: Any, app_id: Any, **options) -> None:
        super().__init__(f'{session_id}:{app_id}', **{'ttl_seconds': TTL_SECONDS, **options})

    @contextmanager
    def waited(self) -> Iterator[bool]:
        """Held for the block once won, waiting up to `WAIT_SECONDS` for whoever has it; whether it was won."""
        deadline = time.monotonic() + WAIT_SECONDS
        won = self.acquire()
        while not won and time.monotonic() < deadline:
            time.sleep(POLL_SECONDS)
            won = self.acquire()
        try:
            yield won
        finally:
            if won:
                self.release()
