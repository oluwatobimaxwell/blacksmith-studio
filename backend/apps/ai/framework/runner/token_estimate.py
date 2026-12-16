"""`TokenEstimator` — local, free approximation of a request's size.

The provider can count exactly, but `count_tokens` is an HTTP round
trip that re-uploads the whole history to ask — and the budget has to
be consulted on every turn, so it cannot afford one. Four characters
per token is the usual English ratio and holds well enough across
prose, JSON payloads and code.

The estimate decides *when to compact*, never *whether a request is
legal*: `TokenBudgetGuard` still measures for real before anything is
refused, and `ContextBudget`'s safety margin covers the drift.
"""

from __future__ import annotations

import json
from typing import Any


class TokenEstimator:
    CHARS_PER_TOKEN: int = 4

    #: An image or PDF block carries no text to count. Roughly
    #: (width × height) / 750 for an image, and a PDF page lands
    #: nearby; a deliberately generous mid-range stand-in, so a history
    #: full of screenshots compacts early rather than late.
    MEDIA_BLOCK_TOKENS: int = 1_600

    @classmethod
    def for_request(
        cls,
        *,
        system: str = '',
        messages: list[dict[str, Any]] | None = None,
        tools: list[dict[str, Any]] | None = None,
    ) -> int:
        """Everything that goes over the wire for one call."""
        return (
            cls.for_text(system)
            + cls._for_json(tools or [])
            + cls.for_messages(messages)
        )

    @classmethod
    def for_messages(cls, messages: list[dict[str, Any]] | None) -> int:
        return sum(cls.for_blocks(m.get('content')) for m in messages or [])

    @classmethod
    def for_blocks(cls, blocks: Any) -> int:
        """One message's content, whatever shape it arrives in — a
        block list, or the bare string a `tool_result` often carries."""
        if isinstance(blocks, str):
            return cls.for_text(blocks)
        if not isinstance(blocks, list):
            return 0
        return sum(cls._for_block(b) for b in blocks)

    @classmethod
    def for_text(cls, text: str) -> int:
        return len(text or '') // cls.CHARS_PER_TOKEN

    @classmethod
    def _for_block(cls, block: Any) -> int:
        if not isinstance(block, dict):
            return 0
        kind = block.get('type')
        if kind == 'text':
            return cls.for_text(block.get('text') or '')
        if kind in ('image', 'document'):
            return cls.MEDIA_BLOCK_TOKENS
        if kind == 'tool_use':
            return cls._for_json(block.get('input'))
        if kind == 'tool_result':
            return cls.for_blocks(block.get('content'))
        return cls._for_json(block)

    @classmethod
    def _for_json(cls, value: Any) -> int:
        if value in (None, '', [], {}):
            return 0
        try:
            serialized = json.dumps(value, default=str)
        except (TypeError, ValueError):
            serialized = str(value)
        return len(serialized) // cls.CHARS_PER_TOKEN
