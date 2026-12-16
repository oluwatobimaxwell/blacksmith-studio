"""`write_ticket` — one ticket, written from the codebase, out of band.

`add_task` writes a ticket in this turn from what the conversation
holds, and for most mid-sprint asks that is right and instant. This is
the other path: the ticket is written from the checkout, beside the
tickets already on the sprint, so it cannot ask for something the
repository already has. It takes minutes, so the ticket arrives as its
own message rather than in this turn — the same shape as
`ask_codebase`, and the same rule about not waiting.

Chat only. There is nowhere to post a follow-up on a voice call.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.code.support import Handoff
from studio.agent.tools.planning.support import SprintLookup

__all__ = ['WriteTicketTool']

ACKNOWLEDGEMENT = (
    'Writing it. The ticket will post itself as a follow-up message in '
    'a few minutes, under your name, and land on the board. Say you are '
    'writing it up and carry on — do not wait, do not call `add_task` '
    'for the same thing, and do not ask again. '
    + Handoff.VOICE
)


class WriteTicketTool(StudioTool):
    """Writes one ticket from the codebase."""

    name: ClassVar[str] = 'write_ticket'
    description: ClassVar[str] = (
        'Write one ticket from the codebase rather than from this '
        'conversation. Use it instead of `add_task` when the ask '
        'touches code that already exists, when you cannot tell whether '
        'the thing asked for is already built or already on the sprint, '
        'or when the right size of the ticket depends on what is there. '
        'The ticket is written from a checkout of the repository, beside '
        'the tickets already on the sprint, and assigned. It takes a few '
        'minutes and posts under your name as a follow-up message, NOT '
        'in this turn — so say you are writing it up and continue. For '
        'a ticket whose shape you already know from the conversation, '
        '`add_task` is instant and is the right tool.'
    )

    class Arguments(ToolArguments):
        sprint_id: str
        ask: str = Field(max_length=600, min_length=8, description='What they asked for, in full and in their words. It is read on its own, so name the thing rather than referring back to what was just said.')
        context: str | None = Field(default=None, max_length=1500, description='What was said around the ask that a ticket-writer would need: why they want it, what they tried, what they ruled out. Plain prose. Omit if nothing.')
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        refusal = Handoff.refusal(ctx)
        if refusal is not None:
            return refusal
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')

        from apps.ai.tasks.write_ticket import run_ticket_writing

        run_ticket_writing.delay(
            sprint_id=str(sprint.id),
            ask=args.ask.strip(),
            context=(args.context or '').strip(),
            **Handoff.task_kwargs(ctx),
        )
        return ToolResult.ok(status='writing', guidance=ACKNOWLEDGEMENT)
