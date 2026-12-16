"""`carry_over_tasks` — move tasks from one sprint to another.

Whenever a task belongs on a different sprint than the one holding
it. Its most common moment is right after `complete_sprint`, which
hands back the sprint's open tasks for exactly this — but it is not
limited to that: "move TICKET-4 to next sprint" mid-cycle is the same
write, and this is the only tool that performs it. `update_task`
deliberately has no `sprint_id`, so that carrying work stays one path
that records a `TASK_CARRIED_OVER` event on the sprint losing the
work.

The list takes one id as happily as ten.
"""

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import Task
from apps.sprints.services import SprintTransitionError, TaskMove

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['CarryOverTasksTool']


class CarryOverTasksTool(StudioTool):
    """Moves tasks onto another sprint."""

    name: ClassVar[str] = 'carry_over_tasks'
    description: ClassVar[str] = (
        'Move one or more tasks onto a different sprint. Use this '
        'whenever a task should live on another sprint than the one '
        'it is on — carrying unfinished work forward after '
        '`complete_sprint`, or moving a single ticket between sprints '
        'mid-cycle because it slipped, got de-scoped, or was filed on '
        'the wrong sprint. This is the only way to change a task\'s '
        'sprint; `update_task` cannot. Tasks keep their code, status '
        'and assignee and go to the end of the target sprint; a '
        'dependency on a task left behind is dropped. The target '
        'sprint must be `planned` or `active` and on this project, and '
        'a done task cannot move.'
    )

    class Arguments(ToolArguments):
        target_sprint_id: str
        task_ids: list[str] = Field(min_length=1)
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        target = SprintLookup.sprint_for(ctx, args.target_sprint_id)
        if target is None:
            return ToolResult.refused(
                'sprint_not_found',
                'Target sprint not found on this project.',
            )
        ids = args.task_ids
        tasks = list(
            Task.objects.filter(
                id__in=ids, sprint__project=ctx.project,
            ).select_related('sprint'),
        )
        if not tasks:
            return ToolResult.refused(
                'task_not_found', 'No matching tasks found on this project.',
            )
        try:
            moved = TaskMove().move(actor=AuditActor.of(ctx), tasks=tasks, target=target)
        except SprintTransitionError as exc:
            return ToolResult.refused('invalid_transition', str(exc))
        return ToolResult.ok(moved=[TaskPayload.of(t) for t in moved])
