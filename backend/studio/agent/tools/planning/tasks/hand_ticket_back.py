"""`hand_ticket_back` — an agent working a Flow stage with no one there gives the ticket to its owner, saying why."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.sprints.services import TaskMutationError

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['HandTicketBackTool']


class HandTicketBackTool(StudioTool):
    name: ClassVar[str] = 'hand_ticket_back'
    description: ClassVar[str] = (
        'Gives a Flow ticket back to its owner when you cannot see its stage through yourself: a choice only a person '
        'can make, access you do not have, or the same failure again after a few tries. `reason` is what they read: '
        'what is wrong and what they need to decide or do, in plain words. The ticket is marked as needing them, they '
        'are told, and nothing moves it until they act. Then stop.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        task_id: str
        reason: str = Field(min_length=1, max_length=2000)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.flow.services.flow_block import FlowBlock

        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        try:
            handed = FlowBlock().hand_back(actor=AuditActor.of(ctx), task=task, reason=args.reason)
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(handed))
