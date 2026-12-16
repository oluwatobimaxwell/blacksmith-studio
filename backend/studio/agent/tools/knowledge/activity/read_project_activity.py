"""`read_project_activity` — what happened on the project lately, person by person."""

from __future__ import annotations

from datetime import timedelta
from typing import ClassVar

from django.utils import timezone
from pydantic import Field

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import ActivityPayload

__all__ = ['ReadProjectActivityTool']

DAYS = 7
MOST_DAYS = 30


class ReadProjectActivityTool(StudioTool):
    name: ClassVar[str] = 'read_project_activity'
    description: ClassVar[str] = (
        "Read what happened on the project over the last days, person by person: pull requests opened and merged, "
        'tickets done, reviews, what they wrote on tickets and in channels, and the tickets they have in flight, '
        'with those stuck for days marked. For "what happened this week", "who is on what" or "what is stuck".'
    )

    class Arguments(ToolArguments):
        days: int = Field(default=DAYS, ge=1, le=MOST_DAYS, description=f'How far back; {DAYS} when left out.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.standups.services.activity_collector import ActivityCollector

        end = timezone.now()
        people = ActivityCollector().collect(project=ctx.project, start=end - timedelta(days=args.days), end=end)
        return ToolResult.ok(days=args.days, people=[ActivityPayload.of(each) for each in people if not each.is_empty])
