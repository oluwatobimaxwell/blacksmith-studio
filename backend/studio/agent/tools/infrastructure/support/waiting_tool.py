"""`WaitingTool` — an infrastructure tool whose answer can still be coming, asked again until it has come."""

from __future__ import annotations

from studio.agent.tools.base import Needs, StudioContext, StudioTool, Surface, ToolResult
from studio.agent.tools.infrastructure import NEEDS
from studio.agent.tools.infrastructure.support.infrastructure_waits import InfrastructureWaits

__all__ = ['WaitingTool']


class WaitingTool(StudioTool):
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)

    def again(self, ctx: StudioContext, waiting_on: str) -> ToolResult:
        return InfrastructureWaits.again(ctx, waiting_on)
