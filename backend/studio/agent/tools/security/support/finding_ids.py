"""`FindingIds` — the findings a security tool acts on, by their ids."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['FindingIds']


class FindingIds(ToolArguments):
    finding_ids: list[str] = Field(description='Their ids, from `security_findings`.')
