"""`reconnect_github` — GitHub refused the developer's access: a card in the chat with the way to reconnect it, so
they need not go looking in Settings. The agent waits for them to say they did."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['ReconnectGithubTool']


class ReconnectGithubTool(StudioTool):
    name: ClassVar[str] = 'reconnect_github'
    description: ClassVar[str] = (
        'Shows the developer a card to reconnect GitHub, when GitHub refused their access: `gh` or `git` says to ask '
        'them to reconnect. Call it in place of telling them where the setting is, say in a line what you could not do, '
        'and wait for them to say they reconnected before trying again.'
    )
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        pass

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.session is None:
            return ToolResult.refused('not_a_chat', 'The card to reconnect GitHub is shown in a chat.')
        return ToolResult.ok(
            message='The developer has a card to reconnect GitHub. Wait for them to say they reconnected, then try again.'
        )
