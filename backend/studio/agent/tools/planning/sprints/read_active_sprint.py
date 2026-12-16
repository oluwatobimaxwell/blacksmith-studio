"""`read_active_sprint` — shorthand for "what's in flight right now".

The EM agent uses this constantly: any time the conversation touches
"the sprint", the agent calls this to ground its response in the
current state rather than guessing. A project may run several sprints
at once, so it answers with all of them.
"""

from typing import ClassVar

from apps.sprints.models import Sprint, SprintStatus

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import SprintPayload

__all__ = ['ReadActiveSprintTool']


class ReadActiveSprintTool(StudioTool):
    """Reads the project's active sprints."""

    name: ClassVar[str] = 'read_active_sprint'
    description: ClassVar[str] = (
        "Return the project's active sprints with their task counts, "
        'oldest first, or `{ok: true, sprints: []}` when none is in '
        'flight. A project can run more than one sprint at once; when '
        'there are several, ask or infer which one the conversation is '
        'about. Use this when the conversation touches "the sprint" '
        'and you need fresh state.'
    )

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        sprints = Sprint.objects.filter(
            project=ctx.project, status=SprintStatus.ACTIVE,
        ).order_by('number')
        return ToolResult.ok(sprints=[SprintPayload.of(sprint) for sprint in sprints])
