"""`security_findings` — what the project's security scans found, worst first."""

from __future__ import annotations

from typing import ClassVar

from apps.security.enums import FindingStatus

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['SecurityFindingsTool']


class SecurityFindingsTool(StudioTool):
    name: ClassVar[str] = 'security_findings'
    description: ClassVar[str] = (
        "List what the project's security scans found, worst first: each finding's id, severity, kind (vulnerable "
        'package, secret in the code, unsafe configuration, unsafe code or live infrastructure), title, where it is '
        'and its fix ticket if one was written. Open findings unless `status` says otherwise.'
    )

    class Arguments(ToolArguments):
        status: FindingStatus | None = None

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.security.services import AgentFindings

        return ToolResult.said(*AgentFindings(ctx.project).listing(args.status or ''))
