"""`AppPublishReplaced` — a publish's worker found its attempt already ended, as abandoned: it stops without a word."""

from __future__ import annotations

__all__ = ['AppPublishReplaced']


class AppPublishReplaced(Exception):
    pass
