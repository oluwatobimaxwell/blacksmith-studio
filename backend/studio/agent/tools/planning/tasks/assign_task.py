"""`assign_task` — set a task's assignee (XOR user/agent), or leave
both empty to unassign."""

from typing import Any, ClassVar

from pydantic import Field

from apps.sprints.models import Task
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

__all__ = ['AssignTaskTool']


class AssignTaskTool(StudioTool):
    """Assigns a task to a person or an agent."""

    name: ClassVar[str] = 'assign_task'
    description: ClassVar[str] = (
        'Assign a task to a person or an agent (not both). Pass neither '
        'to unassign. For a person, put a reference in `user_id`: their '
        'name, email, or numeric id, or `"me"` for the person you are '
        'talking to. The backend resolves it and verifies they are on '
        'the project — if they are not, it tells you why (relay that; '
        'do not guess an id). Use `agent_slug` for an AI agent. The '
        'response echoes `assigned_to` and `previously` so you can '
        'confirm the row landed on the person you meant — always read '
        'those back before reporting success.'
    )

    class Arguments(ToolArguments):
        task_id: str
        user_id: str | None = Field(default=None, description='Person reference: name, email, id, or "me".')
        agent_slug: str | None = Field(default=None)
    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        user_id, assignee_error = SprintLookup.assignee_user_id(
            ctx, args.user_id,
        )
        if assignee_error:
            return assignee_error
        agent_slug = (args.agent_slug or '').strip()
        if user_id and agent_slug:
            return ToolResult.refused(
                'validation_error',
                'Provide at most one of user_id or agent_slug (or neither to unassign).',
            )
        previously = self._assignee_summary(task, ctx)
        try:
            updated = TaskService().assign_task(
                actor=AuditActor.of(ctx), task=task,
                user_id=user_id, agent_slug=agent_slug,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        assigned_to = self._assignee_summary(updated, ctx)
        return ToolResult.ok(
            task=TaskPayload.of(updated),
            assigned_to=assigned_to,
            previously=previously,
        )

    @classmethod
    def _assignee_summary(cls, task: Task, ctx: StudioContext) -> dict[str, Any]:
        """Compact "who is on this task" descriptor for the tool response.

        Emitted for both the pre-mutation and post-mutation states so the
        agent's next turn can read back exactly who landed on the row and
        self-correct if it disagrees. Kind lets the agent branch on
        unassigned / user / agent without inspecting the whole task dict.
        """
        raw_uid = task.assignee_user_id
        if raw_uid:
            # The service assigns `task.assignee_user_id = <str from LLM>`
            # without a refresh, so the id lives on the object as whatever
            # type the resolver returned. Normalize to int here and
            # re-fetch the user when the cached relation is stale.
            uid = cls._as_int(raw_uid)
            cached = task.assignee_user
            if cached is None or getattr(cached, 'pk', None) != uid:
                from apps.users.models import CustomUser
                cached = CustomUser.objects.filter(pk=uid).first()
            first = (getattr(cached, 'first_name', '') or '').strip()
            last = (getattr(cached, 'last_name', '') or '').strip()
            name = f'{first} {last}'.strip() or (getattr(cached, 'email', '') or '')
            return {
                'kind': 'user',
                'id': uid,
                'name': name or f'user #{uid}',
            }
        slug = (task.assignee_agent_slug or '').strip()
        if slug:
            return {
                'kind': 'agent',
                'slug': slug,
                'name': ctx.agent_name(slug),
            }
        return {'kind': 'unassigned'}

    @staticmethod
    def _as_int(value: Any) -> Any:
        """Coerce a stringified id from an LLM tool call back to the
        integer pk the DB stores. Passes non-numeric input through
        unchanged so a future non-integer pk still surfaces cleanly."""
        try:
            return int(value)
        except (TypeError, ValueError):
            return value
