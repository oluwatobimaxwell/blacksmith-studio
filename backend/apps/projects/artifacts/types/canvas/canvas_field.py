"""`CanvasField` — one field an element of the new board may have: whether a value is one it takes, and the sentence
that says what it takes."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

__all__ = ['CanvasField']


@dataclass(frozen=True)
class CanvasField:
    name: str
    accepts: Callable[[Any], bool]
    #: Completes "`<field>` is …" in the refusal.
    takes: str
