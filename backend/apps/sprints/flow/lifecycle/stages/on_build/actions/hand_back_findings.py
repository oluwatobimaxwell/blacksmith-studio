"""`HandBackFindings` — a ticket sent back from Review, Test or Deploy: its chat takes a turn, whose brief carries the
review's findings and the test cases that failed, so the teammate picks the work up where it was. A session still
open on the ticket is ended and waited out first, as a new turn only starts once none is."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class HandBackFindings(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Hand the review findings and failed test cases back to the teammate.'
    built = True
    done_on_reply = True
    takes_turn = True

    #: The stages a ticket comes back to Build from, with something for the teammate to fix.
    SENT_BACK_FROM = FlowStages.CHECKS

    def applies(self, step: FlowStep) -> bool:
        return step.source in self.SENT_BACK_FROM

    def run(self, step: FlowStep) -> ActionResult:
        from apps.sprints.services.runs.task_run_service import TaskRunService
        from apps.sprints.utils.enums import TaskRunKind

        if (waiting := TicketChats.make_room(step.task, None)) is not None:
            return waiting
        chat = TicketChats.of(step.task).first()
        if chat is None:
            return ActionResult(message='No chat worked this ticket yet, so the teammate starts a new one.')
        TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=chat.agent_slug)
        return ActionResult(chat=chat, waiting=True)
