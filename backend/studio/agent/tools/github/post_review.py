"""`post_review` — the reviewer's review published on the ticket's pull request."""

from __future__ import annotations

from typing import ClassVar

from apps.ai.team_duties import TeamDuties
from utils.plural import plural

from studio.agent.tools.base import (
    Effect,
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.github import NEEDS
from studio.agent.tools.github.support import ReviewFinding

__all__ = ['PostReviewTool']


class PostReviewTool(StudioTool):
    name: ClassVar[str] = 'post_review'
    description: ClassVar[str] = (
        "Publish the reviewer's review on this ticket's pull request: each finding as a comment on its line, and the "
        'verdict, which approves with no findings and requests changes with any. Recorded as a review round, '
        'which the ticket needs to close.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.TICKET)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        summary: str
        findings: list[ReviewFinding]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from services.developer import ProjectSandboxDev
        from services.developer.review.findings import FindingsResponse

        task = ctx.ticket
        if not task.github_pr_number:
            return ToolResult.said('No pull request is linked to this ticket, so the review stays in the chat.', 409)
        findings = FindingsResponse.model_validate(args.model_dump())
        published = ProjectSandboxDev(task.sprint.project).publish_found_review(
            task, findings, persona=ctx.review_header(TeamDuties.reviewer_slug()),
        )
        if published is None:
            return ToolResult.said('The review could not be posted on the pull request. It stays in the chat.', 409)
        verdict = 'approved it' if published.event == 'APPROVE' else 'requested changes'
        return ToolResult.said(
            f'Posted the review on pull request #{task.github_pr_number} and {verdict}, '
            f'with {plural(published.inline_count, "inline comment")}.'
        )
