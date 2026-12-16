"""`BucketSessionStore` — the SDK's session store, kept in the bucket."""
from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Any, Callable

from services.claude_code.server.saved_session import SavedSession
from services.claude_code.server.session_grant import SessionGrant
from services.claude_code.server.signed_object import SignedObject

__all__ = ['BucketSessionStore']

logger = logging.getLogger(__name__)

#: How often this run's piece is written while it works. Every write
#: replaces the last, so a stopped run loses at most this much of itself.
WRITE_EVERY_SECONDS = 10


class BucketSessionStore:
    """One session: read once as the run starts, and this run's entries
    written back as one object, straight to the bucket. The grant names the
    two objects, so it can reach no other session.

    The run's piece is rewritten whole rather than appended to, which object
    storage cannot do: a retry is harmless and the order is never in doubt.
    Writes go out in the background, so the agent never waits on the bucket.

    Only the main transcript is kept: a subagent's is its own conversation,
    and the session resumes without it."""

    def __init__(
        self, grant: SessionGrant, *, bucket: Any = SignedObject, clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._grant = grant
        self._bucket = bucket
        self._clock = clock
        self._read: list[dict[str, Any]] | None = None
        #: Each entry encoded once, as it arrives.
        self._lines: list[bytes] = []
        self._last_write = clock()
        self._writing: asyncio.Task | None = None
        #: How many lines the bucket already holds, so an unchanged piece is not sent again.
        self._sent = 0

    @classmethod
    def open(cls, grant: SessionGrant | None, saved: SavedSession | None = None) -> 'BucketSessionStore | None':
        """The session's store, read and ready for the SDK. None when there
        is no session, or it cannot be read: the run goes ahead on a session
        of its own rather than not at all."""
        if grant is None:
            return None
        store = cls(grant)
        try:
            held = store.fetch()
        except OSError:
            logger.warning('session %s: could not be read, running without it', grant.id, exc_info=True)
            return None
        except ValueError:
            # Not JSON lines. Every later run would fail on it the same way.
            logger.warning('session %s: is not a transcript, running without it', grant.id, exc_info=True)
            return None
        if not held:
            (saved or SavedSession()).forget(grant.id)
        logger.info('session %s: %s', grant.id, 'resumed' if held else 'started')
        return store

    def fetch(self) -> bool:
        """Read the session so far, and say whether there is one. Raises
        `OSError` when it cannot be read: starting over would write a second
        beginning on top of the session that exists. `ValueError` when what
        it holds is not a transcript."""
        if self._grant.transcript_url is None:
            return False
        raw = self._bucket.get(self._grant.transcript_url)
        self._read = [json.loads(line) for line in raw.splitlines() if line.strip()]
        return True

    def options(self) -> dict[str, Any]:
        """For the SDK: carried on when the bucket held it, started under its
        own id when it did not."""
        return {
            ('resume' if self._read is not None else 'session_id'): self._grant.id,
            'session_store': self,
            # Every step is handed over as it is written; this store decides
            # how often that reaches the bucket.
            'session_store_flush': 'eager',
        }

    async def load(self, key: dict[str, Any]) -> list[dict[str, Any]] | None:
        return None if key.get('subpath') else self._read

    async def append(self, key: dict[str, Any], entries: list[dict[str, Any]]) -> None:
        if key.get('subpath') or not entries:
            return
        self._lines.extend(json.dumps(entry, separators=(',', ':')).encode() + b'\n' for entry in entries)
        busy = self._writing is not None and not self._writing.done()
        if not busy and self._clock() - self._last_write >= WRITE_EVERY_SECONDS:
            self._last_write = self._clock()
            self._writing = asyncio.create_task(self._write_quietly())

    async def close(self) -> None:
        """Write what is left, after any write still going. Never raises: the
        run's answer is already in hand, and a lost piece must not replace it."""
        if self._writing is not None:
            await self._writing
        await self._write_quietly()

    async def _write_quietly(self) -> None:
        """The next write carries everything this one would have."""
        count = len(self._lines)
        if count == self._sent:
            return
        try:
            await asyncio.to_thread(self._bucket.put, self._grant.upload_url, b''.join(self._lines[:count]))
            self._sent = count
        except Exception:
            logger.warning('session %s: the run so far could not be kept', self._grant.id, exc_info=True)
