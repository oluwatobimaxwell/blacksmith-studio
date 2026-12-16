"""`snippet` — text shortened for a notification's preview."""

from __future__ import annotations


def snippet(body: str, *, limit: int = 240) -> str:
    """Line breaks collapsed to single spaces, so the preview reads as one line, and cut at `limit`."""
    text = ' '.join((body or '').split())
    if len(text) <= limit:
        return text
    return text[: limit - 1] + '…'
