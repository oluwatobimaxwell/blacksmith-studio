"""`write_fix_ticket` — a ticket in the backlog for findings one fix clears, as the Security center writes one."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Effect, Permissions, StudioContext, StudioTool, ToolResult, checked
from studio.agent.tools.security.support import FindingIds

__all__ = ['WriteFixTicketTool']


class WriteFixTicketTool(StudioTool):
    name: ClassVar[str] = 'write_fix_ticket'
    description: ClassVar[str] = (
        "Write a fix ticket into the project's backlog for findings one fix clears, such as every advisory on one "
        'package, only when the developer asks: for work to hand to someone rather than fix here. It says what to change, '
        'where, and that it is done when a scan no longer finds them. Findings that already have a ticket are refused.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]
    Arguments = FindingIds

    @checked
    def act(self, ctx: StudioContext, args: FindingIds, found: ToolResult) -> ToolResult:
        from apps.security.services import AgentFindings

        return ToolResult.said(*AgentFindings(ctx.project).write_fix_ticket(args.finding_ids, ctx.user))
