"""`request_review` — the reviewer asked to review the work's pull request, once the developer says to send it."""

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

__all__ = ['RequestReviewTool']


class RequestReviewTool(StudioTool):
    name: ClassVar[str] = 'request_review'
    description: ClassVar[str] = (
        'Send the pull request of this ticket or chat to the reviewer, moving its tickets to In review. '
        'Only once the developer says to: ask them with `AskUserQuestion` whether to send it for review or keep '
        'working, after opening the pull request or fixing what the reviewer found, and call this when they answer send it. In a chat whose tickets each have '
        "a pull request of their own, pass the ticket's code as `ticket` to send that one. The review reaches you "
        'when it is finished.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (*NEEDS, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        ticket: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services import ActorContext
        from apps.sprints.services.chats.chat_review import ChatReview
        from apps.sprints.services.chats.session_tickets import SessionTickets

        actor = ActorContext(user=ctx.user)
        task = ctx.task
        if task is None and args.ticket:
            task = SessionTickets().ticket(ctx.session, args.ticket)
            if task is None:
                return ToolResult.said(f'This chat works no ticket {args.ticket}. Pass one of its tickets.', 404)
        if task is not None:
            refusal = ChatReview.for_ticket(task, actor=actor)
            if refusal:
                return ToolResult.said(f'The reviewer could not be asked: {refusal}', 409)
        else:
            refusal = ChatReview.again(ctx.session)
            if refusal:
                return ToolResult.said(refusal, 409)
        return ToolResult.said('Sent the pull request to the reviewer. The review reaches you when it is finished.')
