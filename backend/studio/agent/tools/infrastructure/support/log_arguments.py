"""`LogArguments` — how short to make a log: errors alone, lines holding a word, and how many of the newest."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['LogArguments']


class LogArguments(ToolArguments):
    errors_only: bool = False
    search: str = ''
    lines: int = Field(default=300, ge=1, le=1000)

    def digest(self):
        from apps.deployments.services import LogDigest

        return LogDigest(last=self.lines, errors_only=self.errors_only, search=self.search)
