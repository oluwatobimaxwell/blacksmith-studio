from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class FetchedPage:
    url: str
    """The final URL after any redirects."""
    title: str
    text: str
    content_type: str = ''
