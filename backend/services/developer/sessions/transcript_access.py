"""`TranscriptAccess` — what a run is handed to read and write its session."""

from __future__ import annotations

import logging
import time

from services.developer.sessions.session_bucket import SessionBucket
from services.developer.sessions.transcript_store import TranscriptStore

__all__ = ['TranscriptAccess']

logger = logging.getLogger(__name__)


class TranscriptAccess:
    def __init__(self, store: TranscriptStore | None = None, bucket: SessionBucket | None = None) -> None:
        self._store = store or TranscriptStore()
        self._bucket = bucket or SessionBucket()

    def grant(self, session_id: str) -> dict | None:
        """`{id, transcript, upload}`: a URL to read the session so far (None
        when it has not started), and one to write this run's piece. Each
        names one object; neither reaches anything else. None when there is
        no bucket to keep it in, and the run goes ahead on a session of its
        own."""
        if not self._bucket.configured():
            logger.warning('session %s: no bucket configured, the session will not be kept', session_id)
            return None
        stamp = f'{time.time_ns():020d}'
        merged = self._store.merged(session_id, stamp)
        return {
            'id': session_id,
            'transcript': self._bucket.read_url(merged) if merged else None,
            'upload': self._bucket.write_url(TranscriptStore.run_piece(session_id, stamp)),
        }
