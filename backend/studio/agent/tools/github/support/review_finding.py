"""`ReviewFinding` — one finding of a review the agent publishes, as it gives it."""

from __future__ import annotations

from typing import Literal

from studio.agent.tools.base import ToolArguments

__all__ = ['ReviewFinding']


class ReviewFinding(ToolArguments):
    file: str
    line: int
    severity: Literal['low', 'medium', 'high', 'critical']
    summary: str
    failure_scenario: str
    things_to_learn: str = ''
