"""`SearchQuery` — the words, and the operators lifted out of them.

The client parses the same grammar to draw its chips, and sends both
the cleaned text and the parsed filters. Parsing again here is not
duplication for its own sake: a request can arrive from anywhere, and
a server that trusted the client's split would let `in:` reach the
ranker as a search term.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

#: Two characters is the floor. A single letter matches most of the
#: corpus, which is the same as matching none of it.
MIN_TERM = 2

_SPLIT = re.compile(r'[^a-z0-9]+')


@dataclass(frozen=True)
class SearchQuery:
    text: str
    terms: list[str] = field(default_factory=list)

    @classmethod
    def parse(cls, raw: str) -> 'SearchQuery':
        text = (raw or '').strip()
        terms = [
            token for token in _SPLIT.split(text.lower())
            if len(token) >= MIN_TERM
        ]
        return cls(text=text, terms=terms)

    def __bool__(self) -> bool:
        return bool(self.terms)
