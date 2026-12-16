"""DeepSeek's streamed prose, without its tool-call markup.

The markup `DeepSeekToolMarkup` reads back into calls arrives through
the stream first; this keeps it off the screen while it does."""

from __future__ import annotations

from typing import Callable

from apps.ai.framework.models.providers.deepseek_tool_markup import MARKUP_START

#: The longest start of the markup that can sit at the end of a chunk
#: before it is known to be one: `<｜DSML｜` is seven characters.
_HELD = 7


class DeepSeekTextStream:
    """Passes text on as it streams, and stops once the markup starts.
    A chunk's last few characters wait for the next, in case they are
    the markup's beginning."""

    def __init__(self, on_text: Callable[[str], None]) -> None:
        self._on_text = on_text
        self._pending = ''
        self._stopped = False

    def write(self, text: str) -> None:
        if self._stopped:
            return
        self._pending += text
        start = MARKUP_START.search(self._pending)
        if start:
            self._send(self._pending[:start.start()])
            self._pending = ''
            self._stopped = True
            return
        held = self._held_from()
        self._send(self._pending[:held])
        self._pending = self._pending[held:]

    def flush(self) -> None:
        if not self._stopped:
            self._send(self._pending)
        self._pending = ''

    def _held_from(self) -> int:
        last = self._pending.rfind('<', max(0, len(self._pending) - _HELD))
        return last if last != -1 else len(self._pending)

    def _send(self, text: str) -> None:
        if text:
            self._on_text(text)
