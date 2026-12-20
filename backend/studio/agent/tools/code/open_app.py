"""`open_app` — a Studio app's tab opened beside the chat, for the developer to see it: one on for the project."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.studio_apps.builds.chat_app_notices import ChatAppNotices
from apps.studio_apps.models import AppInstallation
from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['OpenAppTool']


class OpenAppTool(StudioTool):
    name: ClassVar[str] = 'open_app'
    description: ClassVar[str] = (
        "Opens a Studio app's tab beside this chat, for the developer to see it. Use it when they ask to see or open "
        'an app, and after building one they can try. Only an app on for this project has a tab: an app still being '
        'built has one only while it runs in development.'
    )
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        id: str = Field(description='The app\'s manifest id, such as "acme.roadmap".')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.session is None:
            return ToolResult.refused('not_a_chat', 'Apps open beside a chat.')
        tabs = dict(AppInstallation.objects.on_for(ctx.project).values_list('app__key', 'app__name'))
        if args.id not in tabs:
            listed = ', '.join(f'{name} ({key})' for key, name in sorted(tabs.items())) or 'none'
            return ToolResult.refused(
                'no_tab',
                f"{args.id} has no tab in this project: it isn't on here. One being built has a tab only while it runs "
                f'in development. The apps with a tab: {listed}.',
            )
        ChatAppNotices(ctx.session).open(args.id)
        return ToolResult.ok(message=f'{args.id} is open beside the chat.')
