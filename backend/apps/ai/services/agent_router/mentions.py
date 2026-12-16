from __future__ import annotations

import re
from collections.abc import Iterable

# Matches @slug only when preceded by start-of-string or a non-identifier
# char — keeps `naledi@example.com` out of the match set.
_MENTION_RE = re.compile(
    r'(?:^|[^A-Za-z0-9_])@([A-Za-z][A-Za-z0-9_-]{0,63})\b',
)


def parse_mentions(text: str, valid_slugs: Iterable[str] | None = None) -> list[str]:
    if not text:
        return []
    raw = (m.group(1).lower() for m in _MENTION_RE.finditer(text))
    if valid_slugs is None:
        seen: set[str] = set()
        out: list[str] = []
        for slug in raw:
            if slug not in seen:
                seen.add(slug)
                out.append(slug)
        return out
    allowed = {s.lower() for s in valid_slugs}
    seen: set[str] = set()
    out: list[str] = []
    for slug in raw:
        if slug in allowed and slug not in seen:
            seen.add(slug)
            out.append(slug)
    return out
