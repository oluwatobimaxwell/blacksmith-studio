"""`ResultStatus` — how a studio tool's call ended."""

from __future__ import annotations

from enum import StrEnum

__all__ = ['ResultStatus']


class ResultStatus(StrEnum):
    OK = 'ok'
    REFUSED = 'refused'
    WAITING = 'waiting'
