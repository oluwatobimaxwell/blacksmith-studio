"""`GapMarker` — a one-line note where the conversation went quiet.

Replayed history carries no timestamps, so a reply sent two weeks
after the question reads exactly like one sent two minutes after it,
and the agent picks up a stale thread as if nothing happened in
between. A marker only where the silence crosses `THRESHOLD` keeps
the ordinary back-and-forth clean, and because it is computed from
the rows' own `created_at` it never changes once written — which is
what lets it live inside the cached, prefix-stable entry list.

One tracker walks one stretch of messages in order: every row
advances it, whether or not that row ends up rendered, so the moment
a silence is measured from is always the last row persisted.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

import humanize

from apps.ai.framework.runner.history_serializer.block_sanitizer import BlockSanitizer


class GapMarker:
    THRESHOLD = timedelta(hours=1)

    def __init__(self, start: datetime | None = None) -> None:
        self._previous_at = start

    def advance(self, at: datetime) -> str:
        """`'[2 weeks later]'` when `at` follows the previous row by
        `THRESHOLD` or more, else `''`. `at` becomes the new reference
        either way."""
        previous_at, self._previous_at = self._previous_at, at
        if previous_at is None:
            return ''
        silence = at - previous_at
        if silence < self.THRESHOLD:
            return ''
        return f'[{humanize.naturaldelta(silence)} later]'

    @staticmethod
    def entry(text: str, content: list[dict[str, Any]]) -> dict[str, Any] | None:
        """The marker as a standalone user turn, for the role collapser
        to fold into the message carrying `content` — unless that
        message opens with a `tool_result`, which has to stay first."""
        if not text or BlockSanitizer.carries_tool_protocol(content):
            return None
        return {'role': 'user', 'content': [{'type': 'text', 'text': text}]}
