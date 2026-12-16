"""`link_pull_request` — the pull request open for the work's branch, linked to its ticket or chat, or one of a chat's
tickets given a pull request of its own."""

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

__all__ = ['LinkPullRequestTool']


class LinkPullRequestTool(StudioTool):
    name: ClassVar[str] = 'link_pull_request'
    description: ClassVar[str] = (
        "Link the pull request open for this ticket's or chat's branch to it, so it shows the pull request. Call it "
        'after opening one with `gh`. In a chat whose tickets each go out in a pull request of their own, pass the '
        "ticket's code as `ticket` and the branch its pull request is opened from as `branch`, once per ticket."
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        ticket: str = ''
        branch: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.github.services.task_branch_service import GithubNotConfigured
        from apps.github.services.task_pr_service import TaskPrService
        from apps.sprints.services import ActorContext
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.utils.subject_ids import branch_of

        actor = ActorContext(user=ctx.user)
        try:
            if not args.ticket:
                pull = TaskPrService().link_open_pr(actor=actor, task=ctx.subject)
                if pull is None:
                    return ToolResult.said(
                        f'No pull request is open for {branch_of(ctx.subject) or "this work"} yet. Open one, then link it.',
                        409,
                    )
                return ToolResult.said(f'Linked pull request #{pull.number} to the {ctx.what}: {pull.url}')
            task = SessionTickets().ticket(ctx.session, args.ticket) if ctx.session is not None else None
            if task is None:
                return ToolResult.said(f'This chat works no ticket {args.ticket}. Pass one of its tickets.', 404)
            if not args.branch.strip():
                return ToolResult.said(f"Pass the branch {args.ticket}'s pull request is opened from as `branch`.", 400)
            pull = TaskPrService().link_ticket_pr(actor=actor, task=task, branch=args.branch.strip())
        except GithubNotConfigured as exc:
            return ToolResult.said(f'The pull request could not be linked: {exc}', 409)
        if pull is None:
            return ToolResult.said(f'No pull request is open for {args.branch} yet. Open one, then link it.', 409)
        return ToolResult.said(f'Linked pull request #{pull.number} to {task.code}: {pull.url}')
