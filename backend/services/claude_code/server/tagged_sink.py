"""`TaggedSink` — a sink that marks each event before passing it on."""

from __future__ import annotations

from typing import Any, Callable

__all__ = ['TaggedSink']


class TaggedSink:
    def __init__(self, sink: Any, tag: Callable[[Any], None]) -> None:
        self._sink = sink
        self._tag = tag

    def emit(self, event: Any) -> None:
        self._tag(event)
        self._sink.emit(event)
