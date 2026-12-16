"""`link_test_cases` — a chat's test cases put on one of its tickets' checklists, or taken off."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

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

__all__ = ['LinkTestCasesTool']


class LinkTestCasesTool(StudioTool):
    name: ClassVar[str] = 'link_test_cases'
    description: ClassVar[str] = (
        "Link test cases already on this chat's checklist to one of the chat's tickets, so they show on that ticket "
        'too and count before it is done; or unlink them with an empty `ticket`. Read the case ids with '
        '`read_test_cases`.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        cases: list[str] = Field(description='The ids of the cases, as `read_test_cases` gives them.')
        ticket: str = Field(default='', description="The ticket's code, such as LDG-7; empty to unlink them.")

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from django.core.exceptions import ValidationError

        from apps.sprints.services import TaskMutationError
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        if ctx.session is None:
            return ToolResult.said("A ticket's own test cases are already on it. Linking is for a chat's cases.", 409)
        ticket = None
        if args.ticket.strip():
            ticket = SessionTickets().ticket(ctx.session, args.ticket)
            if ticket is None:
                return ToolResult.said(f'This chat works no ticket {args.ticket}. Pass one of its tickets.', 404)
        try:
            linked = QaChecklistService().link(ctx.session, args.cases, ticket)
        except ValidationError:
            return ToolResult.said('Some of those are not test case ids. Read them with `read_test_cases`.', 400)
        except TaskMutationError as exc:
            return ToolResult.said(str(exc), 409)
        if not linked:
            return ToolResult.said('None of those cases are on this chat. Read them with `read_test_cases`.', 404)
        where = f'to {ticket.code}' if ticket else 'from their ticket'
        return ToolResult.said(f"{'Linked' if ticket else 'Unlinked'} {plural(linked, 'test case')} {where}.")
