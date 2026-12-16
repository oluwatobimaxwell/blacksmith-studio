"""`offer_studio` — a plain chat's way to the studio, for work that needs the code or tools the chat has not got."""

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

__all__ = ['OfferStudioTool']


class OfferStudioTool(StudioTool):
    name: ClassVar[str] = 'offer_studio'
    description: ClassVar[str] = (
        'Offer the developer the studio, where the agent works in the repository: it changes the code on a branch, '
        'runs the tests, opens pull requests and uses tools this chat has not got. Offer it when what they ask needs '
        'any of that, rather than saying you cannot. It hands nothing over by itself: they get a card with your brief '
        'and go to the studio when they choose, where the brief waits for them to send and this chat is read. `brief` '
        'is written as they would say it there: what to change and why, what you found here that it needs, and how to '
        'know it is done.'
    )
    #: The code session is the studio.
    surfaces = frozenset({Surface.CHAT})

    class Arguments(ToolArguments):
        brief: str = Field(description='The work, as its first message in the studio.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        brief = args.brief.strip()
        if not brief:
            return ToolResult.refused('no_brief', 'Write what the studio should do before offering it.')
        return ToolResult.ok(message='They have a card to go to the studio with your brief. Nothing has started.', brief=brief)
