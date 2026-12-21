"""`offer_publish` — the developer offered Publish for a Studio app built in this chat: a button on the app's card, for
an owner or admin to press. The agent never publishes."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.studio_apps.models import App
from apps.studio_apps.publishing import AppPublishing, AppPublishVersion
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['OfferPublishTool']


class OfferPublishTool(StudioTool):
    name: ClassVar[str] = 'offer_publish'
    description: ClassVar[str] = (
        "Offers Publish for a Studio app built in this chat, as a button on the app's card: an owner or admin presses "
        'it to install the latest save as a new version for the workspace. Use it when the developer asks to publish, '
        'or when the app is ready and they agree. It publishes nothing itself, and you never publish.'
    )
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        id: str = Field(description='The app\'s manifest id, such as "acme.roadmap".')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if ctx.session is None:
            return ToolResult.refused('not_a_chat', 'Publish is offered in a chat.')
        app = App.objects.filter(key=args.id, publisher_id=ctx.project.organization_id).first()
        if app is None:
            return ToolResult.refused('no_app', f'This workspace has no app {args.id} built in Studio.')
        source = AppSourceHistory.latest(app)
        if source is None:
            return ToolResult.refused('nothing_saved', f'{app.name} has nothing saved yet: build it first.')
        version = AppPublishVersion.of(app, source)
        who = (
            'Tell them to press Publish on it.'
            if AppPublishing.may_publish(ctx.session.user, app)
            else 'Only owners and admins can press it: tell them to ask one, or to publish from the Apps page.'
        )
        return ToolResult.ok(
            message=f"Publish is on {app.name}'s card, suggesting {version.suggested}. {who}",
            name=app.name,
        )
