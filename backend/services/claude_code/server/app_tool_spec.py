"""`AppToolSpec` — one of the app's tools as the backend lists it for the session."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['AppToolSpec']


@dataclass(frozen=True)
class AppToolSpec:
    name: str
    description: str
    #: The arguments, as JSON Schema.
    schema: dict[str, Any]
    #: It only reads, so it may run while the agent plans.
    is_read_only: bool = False
