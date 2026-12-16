"""`read_tasks` — list tasks for a sprint, optionally filtered.

The PM / TL / engineering agents use this when reasoning about
specific work items: what's still todo, what's blocked, who's
assigned what.
"""

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import TaskStatus

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import SprintLookup, TaskPayload

__all__ = ['ReadTasksTool']


class ReadTasksTool(StudioTool):
    """Lists a sprint's tasks."""

    name: ClassVar[str] = 'read_tasks'
    description: ClassVar[str] = (
        'List tasks on a sprint, with optional filters for status '
        'and assignee. Use this when the conversation is about '
        'specific work items rather than the sprint as a whole.'
    )

    class Arguments(ToolArguments):
        sprint_id: str
        status: TaskStatus | None = Field(default=None, description='Optional status filter.')
        assignee_user_id: str | None = Field(default=None)
        assignee_agent_slug: str | None = Field(default=None)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused(
                'sprint_not_found',
                'No sprint with that id on this project.',
            )
        qs = sprint.tasks.all().order_by('order', 'created_at')
        if status := args.status:
            qs = qs.filter(status=status)
        if raw_assignee := args.assignee_user_id:
            user_id, assignee_error = SprintLookup.assignee_user_id(
                ctx, raw_assignee,
            )
            if assignee_error:
                return assignee_error
            qs = qs.filter(assignee_user_id=user_id)
        if agent_slug := args.assignee_agent_slug:
            qs = qs.filter(assignee_agent_slug=agent_slug)
        return ToolResult.ok(tasks=[TaskPayload.of(t) for t in qs])
