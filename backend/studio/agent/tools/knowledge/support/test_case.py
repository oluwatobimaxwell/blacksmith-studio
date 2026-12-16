"""`TestCase` — one test case the agent adds to the work's QA checklist."""

from __future__ import annotations

from typing import Literal

from studio.agent.tools.base import ToolArguments

__all__ = ['TestCase']


class TestCase(ToolArguments):
    kind: Literal['ticket', 'regression']
    title: str
    where: str = ''
    steps: str
    expected: str
    why: str = ''
    grounds: list[str] = []
    #: In a chat that works tickets, the code of the ticket the case checks.
    ticket: str = ''
