"""`Need` — something that must be in place before a studio tool can run, and what the agent reads when it is not."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from studio.agent.tools.base.studio_context import StudioContext

__all__ = ['Need']


@dataclass(frozen=True)
class Need:
    #: Whether it is in place for this call.
    check: Callable[[StudioContext], bool]
    #: What the agent reads when it is not.
    refusal: str
    #: A short code for logs and tests.
    reason: str
