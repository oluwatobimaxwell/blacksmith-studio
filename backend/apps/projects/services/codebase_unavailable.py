"""`CodebaseUnavailable` — why a project's codebase cannot be read yet, as the agent is told it."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['CodebaseUnavailable']


@dataclass(frozen=True)
class CodebaseUnavailable:
    reason: str
    message: str

