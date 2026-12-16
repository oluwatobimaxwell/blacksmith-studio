"""The streams a client can subscribe to, and the groups behind them.

Group names are not new — they are the ones already in use, moved here
so the four apps that publish onto `sprint.project.{id}` stop each
spelling it out. `apps/comments/realtime.py` had drifted to a
hardcoded f-string while its neighbours imported a helper; that is the
kind of divergence a shared vocabulary exists to prevent.
"""

from __future__ import annotations

from enum import StrEnum
from typing import Any


class Stream(StrEnum):
    """A fan-out channel, scoped by one id.

    The value is what the client subscribes by; `group` is what the
    channel layer routes on. Keeping them distinct means the wire
    vocabulary and the transport's naming can move independently.
    """

    PROJECT = 'project'
    INBOX = 'inbox'
    VOICE = 'voice'

    def group(self, key: Any) -> str:
        return f'{_GROUP_PREFIX[self]}.{key}'


_GROUP_PREFIX: dict[Stream, str] = {
    Stream.PROJECT: 'sprint.project',
    Stream.INBOX: 'inbox.user',
    Stream.VOICE: 'voice.call',
}
