"""`start_app` — a new Studio app made in the chat's project and added to the chat, so the agent builds it in a folder
of its own, never in another app's."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.studio_apps.builds.app_build_chat import AppBuildChat
from apps.studio_apps.exceptions import AppRefused
from studio.agent.tools.base import Effect, StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['StartAppTool']


class StartAppTool(StudioTool):
    name: ClassVar[str] = 'start_app'
    description: ClassVar[str] = (
        'Makes a new Studio app in this project and adds it to this chat. Use it whenever the person asks for a new '
        "app: never build one in another app's folder or change an app's manifest id. First have them pick its name, "
        "id (from `suggest_app_id`) and what it does from your suggestions, as the build-app skill says. `id` is the app's manifest "
        'id, fixed once made: the workspace\'s name and the app\'s, dotted and lowercase, such as "acme.roadmap". '
        "The app's folder is brought into the sandbox as the next reply starts, so end this reply once it is made, "
        'saying what you will build, and build it in the next.'
    )
    effect = Effect.WRITE
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        name: str = Field(description='What people see the app called.')
        id: str = Field(description='Its manifest id: "<workspace>.<app>", lowercase words with dashes.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.session is None:
            return ToolResult.refused('not_a_chat', 'Apps are made from a code chat.')
        try:
            app = AppBuildChat.start_in(ctx.session, ctx.user, name=args.name, key=args.id)
        except AppRefused as refused:
            return ToolResult.refused('app_refused', refused.said)
        return ToolResult.ok(app_id=str(app.pk), id=app.key, name=app.name)
