from __future__ import annotations

from typing import NamedTuple

from services.developer.claude_code.sent_file import SentFile

__all__ = ['InboxMessage']


class InboxMessage(NamedTuple):
    """A message waiting for a session, with the files sent with it. The session's `gh` fetches the developer's
    GitHub token itself, so none rides along."""

    id: str
    text: str
    files: tuple[SentFile, ...] = ()
    #: Exactly as the developer wrote it, without the note of the page it was sent from: their answer, when the
    #: agent is waiting on one.
    said: str = ''
