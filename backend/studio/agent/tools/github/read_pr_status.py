"""`read_pr_status` — status of a PR + its latest review round.

Read-only. Cheap: reads `PullRequest` + latest `ReviewRound` from the
DB, no GitHub call. Callers use this to check whether the async
review kicked off via `run_code_review` has landed yet.
"""

from __future__ import annotations

from typing import ClassVar

from apps.github.models import PullRequest

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.github.support import ReviewRoundPayload

__all__ = ['ReadPrStatusTool']


class ReadPrStatusTool(StudioTool):
    name: ClassVar[str] = 'read_pr_status'
    description: ClassVar[str] = (
        "Fetch a PR's local record and its latest review round: state, "
        'findings count, and outcome (pending / approved / changes '
        'requested). Read-only. Returns `pr_not_found` if no review '
        'has ever run on this PR — call `run_code_review` first.'
    )

    class Arguments(ToolArguments):
        pr_number: int

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        pr = PullRequest.objects.filter(project=ctx.project, pr_number=args.pr_number).first()
        if pr is None:
            return ToolResult.refused(
                'pr_not_found',
                'No local record for that PR yet. If a review has never '
                'run on this PR, call `run_code_review` first.',
            )
        latest = pr.review_rounds.order_by('-posted_at').first()
        return ToolResult.ok(
            pr_number=pr.pr_number,
            status=pr.status,
            head_branch=pr.head_branch or None,
            head_sha=pr.head_sha or None,
            opened_at=pr.opened_at.isoformat(),
            merged_at=pr.merged_at.isoformat() if pr.merged_at else None,
            latest_review=ReviewRoundPayload.of(latest) if latest else None,
        )
