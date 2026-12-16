"""`Answer` — the developer's answer to a call that waits on them, as the gate hands it back: what the call is told,
and what the `answered` event carries."""
from __future__ import annotations

from typing import Any, Protocol

__all__ = ['Answer']


class Answer(Protocol):
    def result(self, asked: dict[str, Any]) -> Any: ...

    def detail(self) -> dict[str, Any]: ...
