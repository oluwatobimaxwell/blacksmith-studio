"""`ci_report` — where the CI checks on the work's pull request stand."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.github import NEEDS

__all__ = ['CiReportTool']


class CiReportTool(StudioTool):
    name: ClassVar[str] = 'ci_report'
    description: ClassVar[str] = (
        "Read where the CI checks on this ticket's pull request stand: which failed, what each reported, the "
        "lines it pointed at, and the end of a failed job's log. Call it before fixing CI, and again after "
        'pushing to see where the checks stand. Takes no arguments.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        from apps.github.services.ci_report import CiReport

        return ToolResult.said(CiReport().for_task(ctx.subject))
