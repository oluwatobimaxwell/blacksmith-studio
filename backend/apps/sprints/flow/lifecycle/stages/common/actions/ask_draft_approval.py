"""`AskDraftApproval` — the ticket's owner is asked to approve one part of it, once it is written: at once when it is
there already, as soon as the planning agent saves it, or once no turn is under way on the ticket: the planning agent's
drafting, or the teammate's stopping before it. A part already approved is not asked about. Each stage's ask
action names its part."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.draft_part_action import DraftPartAction
from apps.sprints.flow.lifecycle.work.flow_notices import FlowNotices
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AskDraftApproval(DraftPartAction):
    kind = FlowActionKind.EMAIL
    #: On an automatic stage the reviewer approves it in place of the owner (`ReviewDraft`).
    on_automatic = False

    def run(self, step: FlowStep) -> ActionResult:
        if (busy := TicketChats.wait_on_busy(step.task)) is not None:
            return ActionResult(chat=busy.chat, waiting=True, waits_out=True)
        step.task.refresh_from_db()
        return ActionResult(message=self.written(step))

    def written(self, step: FlowStep) -> str:
        draft, task = self.draft, step.task
        if not draft.text(task).strip():
            raise ActionRefused(f'There is no {draft.label} to approve yet.')
        if not FlowNotices().tell_owner(task, draft.ready_event):
            raise ActionRefused(f'The ticket has no owner to approve the {draft.label}.')
        return f'The owner was asked to approve the {draft.label}.'
