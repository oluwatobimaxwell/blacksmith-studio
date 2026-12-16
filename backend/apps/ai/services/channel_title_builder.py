"""Auto-derive the human-visible title for a channel.

Slack-style: take the topic, lower-case it, replace any run of
non-alphanumerics with a single hyphen, cap to a sane length. The
result is meant to be displayed with a leading `#` in UI code.
"""

from __future__ import annotations

import re
from typing import ClassVar


class ChannelTitleBuilder:
    MAX_LENGTH: ClassVar[int] = 60

    _NORMALIZE_RUNS: ClassVar[re.Pattern[str]] = re.compile(r'[^a-z0-9]+')

    def build(self, topic: str) -> str:
        """Return the kebab-cased title. Empty topic → empty string;
        callers should reject that earlier."""
        cleaned = (topic or '').strip().lower()
        if not cleaned:
            return ''
        kebab = self._NORMALIZE_RUNS.sub('-', cleaned).strip('-')
        if not kebab:
            return ''
        if len(kebab) > self.MAX_LENGTH:
            kebab = kebab[: self.MAX_LENGTH].rstrip('-')
        return kebab
