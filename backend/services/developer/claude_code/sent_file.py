from __future__ import annotations

from typing import NamedTuple

__all__ = ['SentFile']


class SentFile(NamedTuple):
    """A file sent with a message: its name, a short-lived link to fetch it from, and for a picture the lasting link
    the model is shown it by."""

    name: str
    url: str
    link: str = ''
