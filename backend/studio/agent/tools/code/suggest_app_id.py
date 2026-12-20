"""`suggest_app_id` — the manifest ids Studio would give new apps of these names in this workspace, and whether each is
taken, so the agent suggests real ones before `start_app`."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.studio_apps.builds.app_id_suggester import AppIdSuggester
from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['SuggestAppIdTool']


class SuggestAppIdTool(StudioTool):
    name: ClassVar[str] = 'suggest_app_id'
    description: ClassVar[str] = (
        'The manifest ids Studio suggests for new apps with these names in this workspace, starting with the '
        "workspace's own handle, and whether each is taken. Call it before asking which id a new app should have, "
        'and suggest only ids it gives that are not taken.'
    )
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        names: list[str] = Field(min_length=1, max_length=5, description='The names the app may have.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.project is None:
            return ToolResult.refused('not_a_project', 'Apps are made in a project.')
        suggester = AppIdSuggester(ctx.project.organization)
        ids = {name: suggester.suggested(name) for name in args.names}
        taken = AppIdSuggester.taken(ids.values())
        return ToolResult.ok(ids=[{'name': n, 'id': i, 'taken': i in taken} for n, i in ids.items() if i])
