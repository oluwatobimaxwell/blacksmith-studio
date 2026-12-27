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
        'Merge the pull request of this ticket or chat into its base branch, squashed, as the developer; merging closes '
        "the ticket. In a chat whose ticket went out in a pull request of its own, pass the ticket's code as `ticket` to "
        'merge that one. Merge when the work is ready, as a developer would. '
        'It merges only once the ticket may close (its review, test '
        'cases and design review passed), every CI check has passed and GitHub can merge it; otherwise it says what has '
        'to happen first, which you tell them. Never merge with `gh`.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        ticket: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        """Only for the work's owner or someone who manages the project, as the merge button."""
        from apps.github.services.pull_request_merge import (
            MergeRefused,
            PullRequestMerge,
        )
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.services.tasks.task_ownership import TaskOwnership

        subject = ctx.subject
        if args.ticket:
            subject = SessionTickets().ticket(ctx.session, args.ticket) if ctx.session is not None else None
            if subject is None:
                return ToolResult.said(f'This chat works no ticket {args.ticket}. Pass one of its tickets.', 404)
        if ctx.user is None or not TaskOwnership.may_decide(ctx.user, subject):
            return ToolResult.said(TaskOwnership.REFUSAL, 403)
        try:
            pr = PullRequestMerge().merge(actor=ctx.user, subject=subject)
        except MergeRefused as exc:
            return ToolResult.said(f'Not merged: {exc}', 409)
        return ToolResult.said(f'Merged pull request #{pr.pr_number} into {pr.base_ref or "the base branch"}.')
