"""`cancel_task` — set a task down during a sprint kickoff.

Used when the user pushes back on a proposed task during the live
kickoff conversation and decides it shouldn't be in the sprint at
all. The row stays for audit and moves to `cancelled`, so the
post-kickoff promotion job skips it on the DRAFT → TODO sweep and
the apprentice can find it in the set-aside drawer and restore it.

This used to stamp a separate `archived_at` column. `cancelled`
already meant "work we put down", and carrying both let the board and
the drawer disagree about where a task lived — a draft that was never
archived belonged to neither.
"""

from __future__ import annotations

from typing import ClassVar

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

__all__ = ['CancelTaskTool']


class CancelTaskTool(StudioTool):
    """Archives a task."""

    name: ClassVar[str] = 'cancel_task'
    description: ClassVar[str] = (
        'Set a task down. Use during a sprint kickoff when the user '
        'wants a proposed task removed from the sprint. The task '
        'leaves their board and the row is preserved so the decision '
        'is auditable — they can restore it from the set-aside drawer '
        'if they change their mind.'
    )

    class Arguments(ToolArguments):
        task_id: str
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        try:
            archived = TaskService().cancel_task(
                actor=AuditActor.of(ctx), task=task,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(archived=True, task=TaskPayload.of(archived))
