"""`TypingBuffer` — what an agent is writing, before it has finished.

A model hands over prose a few characters at a time. Sent as it comes,
that is a socket message per word; held back, it is what the reader
stares at while nothing seems to happen. So the paragraph so far is
sent at most every `INTERVAL`, whole each time: a reader who missed one
message loses nothing, and the next one is complete.

Shared by a ticket's runs and a conversation's replies, which say the
same thing to the same kind of reader.
"""

from __future__ import annotations

import time
from typing import Callable

__all__ = ['TypingBuffer']


class TypingBuffer:
    #: Seconds between sends. Quick enough to read as typing.
    INTERVAL = 0.25
    #: The tail a reader is shown of a paragraph that runs on.
    MAX_CHARS = 2000

    def __init__(
        self,
        send: Callable[[str], None],
        *,
        clock: Callable[[], float] = time.monotonic,
        max_chars: int | None = MAX_CHARS,
    ) -> None:
        """`max_chars=None` sends the text whole, for a reader who is
        shown all of it rather than the latest lines."""
        self._send = send
        self._clock = clock
        self._max_chars = max_chars
        self._text = ''
        self._sent_at: float | None = None

    def add(self, fragment: str) -> None:
        if not fragment:
            return
        self._text += fragment
        if self._max_chars is not None:
            self._text = self._text[-self._max_chars:]
        now = self._clock()
        if self._sent_at is None or now - self._sent_at >= self.INTERVAL:
            self._sent_at = now
            self._send(self._text)

    def reset(self) -> None:
        """The paragraph is finished, and is said in full elsewhere.
        A reader shown part of it is told to put it away."""
        if self._sent_at is not None:
            self._send('')
        self._text = ''
        self._sent_at = None
