"""`read_security_finding` — one finding in full."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['ReadSecurityFindingTool']


class ReadSecurityFindingTool(StudioTool):
    name: ClassVar[str] = 'read_security_finding'
    description: ClassVar[str] = (
        "Read one finding in full, by its id from `security_findings`: the scanner's rule and words, where it is, "
        "what to change and how to know it is fixed. A secret's value is never shown."
    )

    class Arguments(ToolArguments):
        finding_id: str

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.security.services import AgentFindings

        return ToolResult.said(*AgentFindings(ctx.project).read(args.finding_id))
