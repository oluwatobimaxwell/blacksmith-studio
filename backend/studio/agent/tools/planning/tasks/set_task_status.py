"""`set_task_status` — move a task through its lifecycle.

Open to any engineer (audit log captures who did it). Service
rejects status changes on non-active sprints, except cancelling —
setting work down has to stay possible whatever state the sprint is
in.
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

__all__ = ['SetTaskStatusTool']


class SetTaskStatusTool(StudioTool):
    """Moves a task through its statuses."""

    name: ClassVar[str] = 'set_task_status'
    description: ClassVar[str] = (
        'Move a task to a new status. Valid transitions: '
        '`todo → in_progress → in_review → done`, with `blocked` as a '
        'side-track from any state. Only allowed on tasks in an '
        'active sprint.\n'
        'Use `cancelled` for work that is being dropped rather than '
        'finished — it comes off the board, keeps its history, and '
        'moving it back to `todo` undoes it. Cancelling works on any '
        'sprint, active or not. Prefer it over `remove_task` unless '
        'the user explicitly wants the task gone for good.\n'
        'Moving a task to `in_review` starts no review: `request_review` does, and moves its tickets to In review. '
        'In a studio chat, ask the developer first, with `AskUserQuestion`, and use `request_review` once they say '
        'to send it.\n'
        'Moving a task with no linked pull request to `done` needs a `completion_note`: a short account of what was '
        'done to complete the work, kept on the task.\n'
        'On a Flow project the stages are `backlog → plan → specs → build → test → deploy → done`. A ticket leaves Plan '
        'only once a person approved its intent, and Specs once they approved its spec; Flow moves it on itself then. '
        'A move refused for its stage is not tried again: say what it waits for.'
    )

    class Arguments(ToolArguments):
        task_id: str
        status: TaskStatus
        completion_note: str = Field(
            default='',
            description='What was done to complete the work, in a sentence or two. Needed to move a task with no '
            'linked pull request to `done`; ignored otherwise.',
        )

    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        try:
            updated = TaskService().set_task_status(
                actor=AuditActor.of(ctx),
                task=task,
                status=args.status,
                completion_note=args.completion_note,
                holds=True,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(updated))
