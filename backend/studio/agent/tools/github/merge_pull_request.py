"""`merge_pull_request` — the work's pull request merged, squashed, as the developer, when it may be."""

from __future__ import annotations

from typing import ClassVar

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

__all__ = ['MergePullRequestTool']


class MergePullRequestTool(StudioTool):
    name: ClassVar[str] = 'merge_pull_request'
    description: ClassVar[str] = (
        "Merge the pull request of this ticket or chat into its base branch, squashed, as the developer; merging closes "
        'the ticket. Only when they ask you to merge it, or when you were asked to ship a ticket on an automatic Deploy. '
        'It merges only once the ticket may close (its review, test '
        'cases and design review passed), every CI check has passed and GitHub can merge it; otherwise it says what has '
        'to happen first, which you tell them. Never merge with `gh`. Takes no arguments.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        """Only for the work's owner or someone who manages the project, as the merge button."""
        from apps.github.services.pull_request_merge import (
            MergeRefused,
            PullRequestMerge,
        )
        from apps.sprints.services.tasks.task_ownership import TaskOwnership

        if ctx.user is None or not TaskOwnership.may_decide(ctx.user, ctx.subject):
            return ToolResult.said(TaskOwnership.REFUSAL, 403)
        try:
            pr = PullRequestMerge().merge(actor=ctx.user, subject=ctx.subject)
        except MergeRefused as exc:
            return ToolResult.said(f'Not merged: {exc}', 409)
        return ToolResult.said(f'Merged pull request #{pr.pr_number} into {pr.base_ref or "the base branch"}.')
