"""`open_app` — a Studio app's tab opened beside the chat, for the developer to see it: its dev install as this chat runs
it, or else the app on for the project. The chat's card on the app opens the same one."""

from __future__ import annotations

import re
from typing import ClassVar

from pydantic import Field

from apps.studio_apps.builds.chat_app_notices import ChatAppNotices
from apps.studio_apps.models import App, AppInstallation
from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['OpenAppTool']


class OpenAppTool(StudioTool):
    name: ClassVar[str] = 'open_app'
    description: ClassVar[str] = (
        "Opens a Studio app's tab beside this chat, for the developer to see it. Use it when they ask to see or open "
        'an app, and after building one they can try. An app being built has a tab once it runs in development, as it '
        'does in this chat; any other only when it is on for this project. Give a `route` to open it on one of its '
        'pages, as after building that page.'
    )
    #: A page's route with its parameters filled in, and any query.
    ROUTE: ClassVar[re.Pattern[str]] = re.compile(r'^/[^\s#]{0,499}$')
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        id: str = Field(description='The app\'s manifest id, such as "acme.roadmap".')
        route: str = Field(
            default='',
            description='The page to open it on, its path with the parameters filled in, such as "/tickets/abc". '
            'Without one, its tab opens where it was.',
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.session is None:
            return ToolResult.refused('not_a_chat', 'Apps open beside a chat.')
        if args.route and not self.ROUTE.match(args.route):
            return ToolResult.refused('bad_route', 'A route is a path in the app, such as "/" or "/tickets/abc".')
        tabs = dict(AppInstallation.objects.on_for(ctx.project).values_list('app__key', 'app__name'))
        mine = App.dev_key(args.id, ctx.project.organization_id, ctx.session.user_id)
        runs_here = App.objects.filter(key=mine, dev_chat=ctx.session).exists()
        tab = next((key for key in ((mine if runs_here else ''), args.id) if key in tabs), None)
        if tab is None:
            listed = ', '.join(f'{name} ({key})' for key, name in sorted(tabs.items())) or 'none'
            return ToolResult.refused(
                'no_tab',
                f"{args.id} has no tab in this project: it isn't on here. One being built has a tab only while it runs "
                f'in development. The apps with a tab: {listed}.',
            )
        ChatAppNotices(ctx.session).open(tab, args.route)
        where = f' on {args.route}' if args.route else ''
        return ToolResult.ok(message=f'{args.id} is open beside the chat{where}.')
