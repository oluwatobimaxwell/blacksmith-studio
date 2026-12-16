"""`UsageTap` — what a model answer cost, read as it passes through."""

from __future__ import annotations

import json
from typing import Any

__all__ = ['BILLED_COUNTS', 'UsageTap']

#: The API's names on the left, the ledger's on the right. The API
#: reports the cache being read; the ledger records the input as cached.
COUNTS = {
    'input_tokens': 'input_tokens',
    'output_tokens': 'output_tokens',
    'cache_read_input_tokens': 'cached_input_tokens',
    'cache_creation_input_tokens': 'cache_creation_input_tokens',
}
BILLED_COUNTS = tuple(COUNTS.values())

#: The only events that say what an answer cost. Everything else in a
#: stream is its text, and is not decoded.
PRICED_EVENTS = (b'message_start', b'message_delta')


class UsageTap:
    """Fed a streamed answer chunk by chunk, or a whole one at once.

    A stream says its usage twice: `message_start` carries the input,
    `message_delta` the output so far, and both are running totals. So
    each count keeps the largest figure seen: a later event that leaves
    one out, or reports it as zero, must not make a turn look cheaper.
    """

    def __init__(self) -> None:
        self._partial = b''
        self._priced = False
        self._model = ''
        self._counts: dict[str, int] = {}
        #: The stream has reported its final output count.
        self.complete = False

    def feed(self, chunk: bytes) -> None:
        if self.complete:
            return
        lines = (self._partial + chunk).split(b'\n')
        self._partial = lines.pop()
        for line in lines:
            self._line(line.strip())

    def read_whole(self, body: bytes) -> None:
        answer = self._decoded(body)
        self._model = str(answer.get('model') or '')
        self._take(answer.get('usage'))
        self.complete = bool(self._counts)

    @property
    def usage(self) -> dict[str, Any] | None:
        """One model's counts, named as the ledger names them, or None
        when the answer said nothing about what it cost."""
        if not self._counts:
            return None
        return {
            'model': self._model,
            **{ours: self._counts.get(theirs, 0) for theirs, ours in COUNTS.items()},
        }

    def _line(self, line: bytes) -> None:
        if line.startswith(b'event:'):
            self._priced = line[6:].strip() in PRICED_EVENTS
        elif line.startswith(b'data:') and self._priced:
            self._event(self._decoded(line[5:]))

    def _event(self, event: dict[str, Any]) -> None:
        kind = event.get('type')
        if kind == 'message_start':
            message = event.get('message') or {}
            self._model = str(message.get('model') or self._model)
            self._take(message.get('usage'))
        elif kind == 'message_delta':
            self._take(event.get('usage'))
            self.complete = True

    def _take(self, usage: Any) -> None:
        if not isinstance(usage, dict):
            return
        for name in COUNTS:
            value = usage.get(name)
            if isinstance(value, int) and value >= 0:
                self._counts[name] = max(value, self._counts.get(name, 0))

    @staticmethod
    def _decoded(raw: bytes) -> dict[str, Any]:
        try:
            decoded = json.loads(raw)
        except (ValueError, UnicodeDecodeError):
            return {}
        return decoded if isinstance(decoded, dict) else {}
