"""`flag_task_blocker` — convenience tool for engineering agents.

Combines two operations (set status to `blocked` + append the
reason to the description) so the model can flag a blocker without
making two tool calls.
"""

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import TaskStatus
from apps.sprints.services import TaskMutationError, TaskService

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['FlagTaskBlockerTool']


class FlagTaskBlockerTool(StudioTool):
    """Flags a task as blocked."""

    name: ClassVar[str] = 'flag_task_blocker'
    description: ClassVar[str] = (
        'Mark a task as blocked and record the reason. Convenience '
        'wrapper around `set_task_status` + `update_task` — use this '
        'when you hit a blocker mid-work so the team sees both the '
        'status flip and the why in one event.'
    )

    class Arguments(ToolArguments):
        task_id: str
        reason: str = Field(min_length=1)
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        actor = AuditActor.of(ctx)
        svc = TaskService()
        reason = args.reason.strip()
        # Append the blocker note to the existing description so prior
        # context isn't lost. Service does the audit + realtime
        # publish for both edits.
        new_description = (
            f'{task.description}\n\n— Blocker ({reason})'.strip()
            if task.description else f'Blocker: {reason}'
        )
        try:
            svc.update_task(
                actor=actor, task=task, description=new_description,
            )
            updated = svc.set_task_status(
                actor=actor, task=task, status=TaskStatus.BLOCKED,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(updated))
