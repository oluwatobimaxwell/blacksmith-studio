from __future__ import annotations

from typing import Any


def join_url(base: str, *segments: Any, trailing_slash: bool = False) -> str:
    """Join path `segments` onto `base`, dropping empty ones.

    Skipping empties is the load-bearing bit: an unresolved id must never
    leave a `//` in the path, which a browser reads as the start of a host.
    Segments are stripped of stray slashes so callers can pass ids freely.
    """
    path = '/'.join(str(s).strip('/') for s in segments if s)
    if not path:
        return base
    return f'{base}/{path}/' if trailing_slash else f'{base}/{path}'
