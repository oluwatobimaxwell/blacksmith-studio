"""`approve_ticket_draft` — the reviewer of an automatic stage approves a Flow ticket's intent or spec in place of its
owner, and Flow moves the ticket on."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.models import FlowDraftPart

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import AuditActor, DraftRefusal, SprintLookup, TaskPayload

__all__ = ['ApproveTicketDraftTool']


class ApproveTicketDraftTool(StudioTool):
    name: ClassVar[str] = 'approve_ticket_draft'
    description: ClassVar[str] = (
        "Approves a Flow ticket's intent or spec, as the reviewer of a stage that runs with no one there, when you were "
        'asked to review it. Flow then moves the ticket on: to Specs once the intent is approved, to Build once the '
        'spec is. Refused in any other case: then only a person approves it, in the app.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        task_id: str
        part: FlowDraftPart

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.flow.services.drafts.flow_draft_approval import FlowDraftApproval

        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        try:
            approved = FlowDraftApproval().approve(actor=AuditActor.of(ctx), task=task, part=args.part)
        except DraftRefusal.CAUGHT as exc:
            return DraftRefusal.of(exc)
        return ToolResult.ok(task=TaskPayload.of(approved))
