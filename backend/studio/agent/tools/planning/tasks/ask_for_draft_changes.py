"""`ask_for_draft_changes` — the reviewer of an automatic stage asks the planning agent to change a Flow ticket's
intent or spec, saying what is missing."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import FlowDraftPart
from apps.sprints.services import TaskMutationError

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['AskForDraftChangesTool']


class AskForDraftChangesTool(StudioTool):
    name: ClassVar[str] = 'ask_for_draft_changes'
    description: ClassVar[str] = (
        "As the reviewer of a stage that runs with no one there: sends a Flow ticket's intent or spec back to the "
        'planning agent, with exactly what is missing or wrong. Once your turn ends the planning agent rewrites it, '
        'and you are asked to review it again. Refused after a few rounds: then hand the ticket back to its owner.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        task_id: str
        part: FlowDraftPart
        missing: str = Field(min_length=1, max_length=4000)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews

        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        try:
            FlowDraftReviews.ask_changes(actor=AuditActor.of(ctx), task=task, part=args.part, note=args.missing)
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(task))
