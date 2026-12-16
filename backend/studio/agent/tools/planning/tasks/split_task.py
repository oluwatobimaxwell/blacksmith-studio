"""`split_task` — replace one DRAFT task with two during a sprint kickoff.

Used when the user says "this is too big" or "these are really two
things." The original task is cancelled, and the two
new pieces are created in DRAFT so the rest of the kickoff
amendments can keep working against them.

Only DRAFT tasks can be split. Once a task is past DRAFT it has been
engaged with and shouldn't be silently disappeared.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import TaskStatus
from apps.sprints.services import (
    TaskDraftSpec,
    TaskMutationError,
    TaskService,
)

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload, TaskPiece

__all__ = ['SplitTaskTool']


SPLITTABLE = (TaskStatus.DRAFT, TaskStatus.TODO)


class SplitTaskTool(StudioTool):
    """Splits a task into smaller ones."""

    name: ClassVar[str] = 'split_task'
    description: ClassVar[str] = (
        'Split a task nobody has started into two. The original is '
        'cancelled; the two pieces land finished, in TODO, and keep '
        'the original\'s assignee. Use when the user says a task is '
        'too big or really two separate outcomes. Each piece needs a '
        '`title` and a full `description` — the same PM brief '
        '`draft_sprint_tasks` writes, in the same product-level voice: '
        'no tech, no components, no frameworks.'
    )

    class Arguments(ToolArguments):
        task_id: str
        pieces: list[TaskPiece] = Field(min_length=2, max_length=2)
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        # Stated here rather than inherited from the write below:
        # `cancel_task` accepts any status, as cancelling should, so
        # the rule the description promises has to be its own line.
        # Not-yet-started means draft or todo — work in flight is
        # somebody's, and splitting it out from under them is not a
        # planning move.
        if task.status not in SPLITTABLE:
            return ToolResult.refused(
                'invalid_operation',
                f'Cannot split a task in status {task.status}; only '
                'a task nobody has started can be split.',
            )

        actor = AuditActor.of(ctx)
        sprint = task.sprint
        specs = [
            TaskDraftSpec(
                title=piece.title,
                short_description=piece.description,
                assignee_user_id=task.assignee_user_id or ctx.user.id,
                domain=task.domain,
            )
            for piece in args.pieces
        ]

        service = TaskService()
        try:
            service.cancel_task(actor=actor, task=task)
            created = service.bulk_create_tasks(
                actor=actor, sprint=sprint, specs=specs,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(
            cancelled_task_id=str(task.id),
            new_tasks=[TaskPayload.of(t) for t in created],
        )
