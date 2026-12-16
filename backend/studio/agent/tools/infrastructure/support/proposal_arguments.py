"""`ProposalArguments` — the arguments of a change the developer confirms first."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['ProposalArguments']


class ProposalArguments(ToolArguments):
    why: str = Field(default='', description='Why, in one sentence the developer reads before confirming.')
