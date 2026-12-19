"""`BackendRequest` — one request Studio sends an app's backend."""

from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['BackendRequest']


@dataclass(frozen=True)
class BackendRequest:
    method: str
    #: On the backend's server, with its query: `studio/mcp`, `hello?x=1`.
    path: str
    timeout: int
    headers: dict[str, str] = field(default_factory=dict)
    body: bytes = b''
