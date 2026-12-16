"""Helpers for working with Anthropic-style `content_blocks` lists.

`Message.content_blocks` mirrors Anthropic's content shape verbatim so
it can be fed back to the model with no transformation. Anywhere a
caller needs the plain-text view of that structure — search-text
extraction, transcript rendering, debug logging — should go through
these helpers so the JSON-walking logic lives in one place.
"""

from __future__ import annotations

from typing import Any


def text_from_blocks(blocks: Any) -> str:
    """Flatten Anthropic content blocks to a single space-joined string.

    Walks the list and concatenates every `{type: 'text'}` block's
    `text` field. Non-list inputs and non-text block types are ignored
    so this is safe to call on freshly-deserialised JSON without
    pre-validation.
    """

    if not isinstance(blocks, list):
        return ''
    parts: list[str] = []
    for b in blocks:
        if isinstance(b, dict) and b.get('type') == 'text':
            t = (b.get('text') or '').strip()
            if t:
                parts.append(t)
    return ' '.join(parts)
