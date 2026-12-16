"""`mute_security_findings` — findings that are not a problem here muted, with why, as the Security center mutes them."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import Effect, Permissions, StudioContext, StudioTool, ToolResult, checked
from studio.agent.tools.security.support import FindingIds

__all__ = ['MuteSecurityFindingsTool']


class MuteSecurityFindingsTool(StudioTool):
    name: ClassVar[str] = 'mute_security_findings'
    description: ClassVar[str] = (
        'Mute findings that are not a problem here, only once the developer agrees: each stays muted when scans see it '
        'again, with your reason kept on it for the team. The reason says why in a sentence or two, such as the code '
        'never calls the vulnerable function, or the key is a test key with no access.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_PROJECT]

    class Arguments(FindingIds):
        note: str = Field(description='Why they are not a problem here.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.security.services import AgentFindings

        return ToolResult.said(*AgentFindings(ctx.project).mute(args.finding_ids, args.note))
