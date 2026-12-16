"""Where a run's events go while there is nobody streaming them.

The agent emits events as it works; this writes them to the log so a
run in flight is visible instead of silent until it finishes. When the
caller can consume a live stream, it becomes a second sink beside this
one — the agent will not need to change.

Text deltas are counted, not printed. They arrive a few characters at
a time and would bury every line that matters, and the completed block
says the same thing once. The count is kept because it is the one
thing the completed block cannot tell you: that output was flowing.
"""
from __future__ import annotations

import logging

from services.claude_code.server.config import config
from services.claude_code.server.events import AgentEvent

logger = logging.getLogger(__name__)


class ProgressLog:
    def __init__(self, run_id: str) -> None:
        self._run = run_id
        self._streamed = 0

    def emit(self, event: AgentEvent) -> None:
        # Dispatch by kind: `_on_<kind>` for each constant in
        # `events`. A kind with no method here is one this sink has
        # nothing to say about, which is not an error.
        handler = getattr(self, f'_on_{event.kind}', None)
        if handler is not None:
            handler(event.detail)

    def _on_status(self, detail: dict) -> None:
        self._log(logging.DEBUG, '· %s %s',
                  detail.get('subtype') or '?', detail.get('state') or '')

    def _on_tool(self, detail: dict) -> None:
        self._log(logging.INFO, '→ %s(%s)',
                  detail.get('name'), detail.get('summary') or '')

    def _on_tool_result(self, detail: dict) -> None:
        self._log(logging.INFO, '← %s, %d chars',
                  'failed' if detail.get('failed') else 'ok',
                  detail.get('size') or 0)

    def _on_thinking(self, detail: dict) -> None:
        self._log(logging.DEBUG, '~ %s', self._excerpt(detail.get('text')))

    def _on_text(self, detail: dict) -> None:
        self._log(logging.INFO, '» %s', self._excerpt(detail.get('text')))

    def _on_text_delta(self, detail: dict) -> None:
        self._streamed += len(detail.get('text') or '')

    def _on_result(self, detail: dict) -> None:
        duration = (detail.get('duration_ms') or 0) / 1000
        cost = detail.get('cost_usd')
        self._log(
            logging.INFO,
            '%s in %.1fs · %s turns · %d chars streamed%s',
            'failed' if detail.get('failed') else 'done',
            duration,
            detail.get('turns') if detail.get('turns') is not None else '?',
            self._streamed,
            f' · ${cost:.4f}' if isinstance(cost, (int, float)) else '',
        )

    def _log(self, level: int, fmt: str, *args) -> None:
        logger.log(level, 'run=%s ' + fmt, self._run, *args)

    @staticmethod
    def _excerpt(text) -> str:
        if not isinstance(text, str):
            return ''
        flat = ' '.join(text.split())
        return flat if len(flat) <= config.EXCERPT_CHARS else (
            flat[:config.EXCERPT_CHARS] + '…'
        )
