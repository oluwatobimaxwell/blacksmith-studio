"""`write_ticket_draft` — the intent or the spec of a Flow ticket saved, while the ticket is in the stage that drafts
it: the intent in Plan, the spec in Specs. Its owner then approves it."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field
from rest_framework.exceptions import PermissionDenied

from apps.sprints.models import FlowDraftPart
from apps.sprints.services import TaskMutationError

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['WriteTicketDraftTool']


class WriteTicketDraftTool(StudioTool):
    name: ClassVar[str] = 'write_ticket_draft'
    description: ClassVar[str] = (
        "Saves a Flow ticket's intent or spec. `intent`, while the ticket is in Plan: what is wanted, why, and the limits "
        'the work stays within, in a few plain sentences. `spec`, while it is in Specs: what to build, the parts of the '
        "code it changes, and requirements a person can test; it replaces the ticket's description. The text replaces "
        'what is there, so pass all of it. Saving takes back an approval the part had, and its owner approves it again.\n'
        'Only a person approves a part, in the app: no tool does. A ticket in Plan cannot take a spec or move on until '
        'its intent is approved, and Flow moves it to Specs then. When a save is refused for its stage, say what waits '
        'on whom and stop: trying again changes nothing.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        task_id: str
        part: FlowDraftPart
        text: str = Field(min_length=1, max_length=20000)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.flow.services.drafts import FlowDraftWriter

        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        try:
            written = FlowDraftWriter().write(actor=AuditActor.of(ctx), task=task, part=args.part, text=args.text)
        except (TaskMutationError, PermissionDenied) as exc:
            return ToolResult.refused(
                'invalid_operation', str(exc.detail if isinstance(exc, PermissionDenied) else exc)
            )
        return ToolResult.ok(task=TaskPayload.of(written))
