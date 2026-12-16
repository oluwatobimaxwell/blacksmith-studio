"""`ask_codebase` — hand a question to the developer and carry on.

The other tools here answer in milliseconds because they are a grep or
a directory listing. This one runs an agent over the whole repository,
which takes minutes: it can follow a call chain, compare a branch
against its base, or search the history for when something changed.
That is worth waiting for and not worth blocking a conversation for,
so the answer arrives as its own message rather than in this turn.

Chat only. There is nowhere to post a follow-up on a voice call.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import (
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.code.support import Handoff

__all__ = ['AskCodebaseTool']

ACKNOWLEDGEMENT = (
    'Looking it up. The answer will post itself as a follow-up message '
    'in a minute or two, under your name. Say you are checking and '
    'carry on — do not wait, and do not ask again for the same thing. '
    + Handoff.VOICE
)


class AskCodebaseTool(StudioTool):
    name: ClassVar[str] = 'ask_codebase'
    description: ClassVar[str] = (
        'Ask an agent that reads the whole codebase a question that '
        'needs more than a grep — how something works end to end, why '
        'a change was made, whether a pattern is used consistently, or '
        'what a piece of code actually does. It reads files, follows '
        'call chains and searches history. This is you reading the '
        'code, not a hand-off — the answer posts under your name a '
        'minute or two later, NOT in this turn, so say you are '
        'checking and continue. For a quick lookup of a known file or '
        'string, use read_file or grep_files instead — those answer '
        'immediately.'
    )
    #: The code session explores the repository itself.
    surfaces = frozenset({Surface.CHAT})

    class Arguments(ToolArguments):
        question: str = Field(
            min_length=8,
            max_length=500,
            description=(
                'The question, in full. It is read on its own with '
                'none of this conversation for context, so name '
                'the thing you are asking about rather than '
                'referring back to what was just said.'
            ),
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        refusal = Handoff.refusal(ctx)
        if refusal is not None:
            return refusal
        from apps.ai.tasks.ask_codebase import run_codebase_question

        run_codebase_question.delay(question=args.question.strip(), **Handoff.task_kwargs(ctx))
        return ToolResult.ok(status='asked', guidance=ACKNOWLEDGEMENT)
