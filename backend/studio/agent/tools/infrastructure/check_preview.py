"""`check_preview` — whether the site the chat's work is shown on answers, and lets the studio frame it."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Needs,
    Permissions,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure import NEEDS

__all__ = ['CheckPreviewTool']


class CheckPreviewTool(StudioTool):
    name: ClassVar[str] = 'check_preview'
    description: ClassVar[str] = (
        "Check the site this chat's work is shown on in the studio's Previews tab: whether it answers, and whether it "
        'lets the studio show it in a frame, with the headers that refuse it when it does not.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)
    permissions = [Permissions.VIEW_ENVIRONMENT]

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services.agent import PreviewCheck
        from apps.sprints.utils.subject_ids import branch_of

        check = PreviewCheck(ctx.project, branch_of(ctx.subject) or '', is_ticket=ctx.task is not None)
        return ToolResult.said(*check.words())
