"""`remove_task` — a task taken out: of the sprint plan open in its editor beside the chat, for the team to save, or
deleted for good, with its comments and PR links (the audit event keeps a snapshot)."""

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import SprintStatus, TaskStatus
from apps.sprints.services import TaskService

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.writing.support import PageWrite, SprintPlanPage
from studio.agent.tools.planning.support import AuditActor, SprintLookup

__all__ = ['RemoveTaskTool']


class RemoveTaskTool(StudioTool):
    name: ClassVar[str] = 'remove_task'
    description: ClassVar[str] = (
        'Takes a task out. With the sprint plan open in its editor beside the chat, it comes out of the plan for the '
        'team to check and save, named by its id or the key you gave it; a task somebody has started stays. Otherwise '
        'the task is deleted for good, in any state, with its comments and PR links: this cannot be undone. Prefer '
        '`set_task_status` with `cancelled` when they want work dropped or off the board, which is reversible, and '
        'confirm first if the task has been started.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    class Arguments(ToolArguments):
        task_id: str = Field(max_length=64, description='The task, by its id; in the plan open beside the chat, its id or the key you gave it.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        page = SprintPlanPage.open(ctx)
        if page is not None:
            return self._from_plan(args, page)
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        task_id = str(task.id)
        TaskService().delete_task(actor=AuditActor.of(ctx), task=task)
        return ToolResult.ok(deleted=True, task_id=task_id)

    @staticmethod
    def _from_plan(args: Arguments, page: SprintPlanPage) -> ToolResult:
        if page.sprint.status != SprintStatus.DRAFT:
            task = next((task for task in page.sprint.tasks.all() if str(task.pk) == args.task_id), None)
            if task is not None and task.status != TaskStatus.TODO:
                return PageWrite.invalid(f'"{task.title}" has been started, so it has to stay on the sprint.')
        return PageWrite.of({'key': args.task_id}, {'key': 'tasks'}, page.view)
