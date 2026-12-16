"""`Effect` — whether a studio tool only reads or also changes something."""

from __future__ import annotations

from enum import StrEnum

__all__ = ['Effect']


class Effect(StrEnum):
    READ = 'read'
    WRITE = 'write'
