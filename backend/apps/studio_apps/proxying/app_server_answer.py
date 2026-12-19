"""`AppServerAnswer` — what an app's hosted backend answered a screen's call with."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['AppServerAnswer']


@dataclass(frozen=True)
class AppServerAnswer:
    status: int
    content_type: str
    body: bytes
