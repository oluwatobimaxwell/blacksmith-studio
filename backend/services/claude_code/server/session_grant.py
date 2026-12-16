"""`SessionGrant` — the session a run belongs to, and its access to the bucket."""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

__all__ = ['SessionGrant']

#: What the SDK names a session: a UUID. Anything else is refused before it
#: reaches a path.
_ID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')


@dataclass(frozen=True)
class SessionGrant:
    id: str
    #: A signed URL to read the transcript so far; None for a session not yet started.
    transcript_url: str | None
    #: A signed URL to write this run's own piece of it.
    upload_url: str

    @classmethod
    def parse(cls, value: Any) -> 'SessionGrant | None':
        """The grant in a run's payload, or None when it is not one."""
        if not isinstance(value, dict) or not isinstance(value.get('id'), str) or not _ID.match(value['id']):
            return None
        transcript, upload = value.get('transcript'), value.get('upload')
        if transcript is not None and not cls._is_url(transcript):
            return None
        if not cls._is_url(upload):
            return None
        return cls(id=value['id'], transcript_url=transcript, upload_url=upload)

    @staticmethod
    def _is_url(value: Any) -> bool:
        return isinstance(value, str) and value.startswith(('http://', 'https://'))
