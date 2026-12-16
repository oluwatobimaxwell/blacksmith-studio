"""Writes a run's events to an open connection as NDJSON."""
from __future__ import annotations

import json
from typing import Any, BinaryIO

from services.claude_code.server.events import AgentEvent
from services.claude_code.server.outcome import Outcome


class NdjsonSink:
    """One JSON object per line, flushed as it is produced.

    A failed write means the caller hung up, and it is left to
    propagate: the run should be abandoned, not finished for nobody.
    """

    def __init__(self, out: BinaryIO) -> None:
        self._out = out

    def emit(self, event: AgentEvent) -> None:
        self._write(event.as_dict())

    def write(self, payload: dict[str, Any]) -> None:
        """One arbitrary line. For producers that are not agent runs —
        the scaffold's console output comes through here."""
        self._write(payload)

    def done(
        self,
        *,
        ok: bool,
        outcome: Outcome | None = None,
        reason: str | None = None,
        detail: str | None = None,
    ) -> None:
        """The terminal line, carrying what `/run` would have returned.

        Best-effort: a caller that has already hung up is the usual
        reason a run ends early, and there is nobody left to tell."""
        try:
            self._write({
                'kind': 'done',
                'ok': ok,
                'reason': reason,
                'detail': detail,
                **(outcome.as_dict() if outcome else
                   {'text': None, 'structured': None}),
            })
        except OSError:
            pass

    def _write(self, payload: dict[str, Any]) -> None:
        line = json.dumps(payload, default=str).encode('utf-8')
        self._out.write(line + b'\n')
        self._out.flush()
