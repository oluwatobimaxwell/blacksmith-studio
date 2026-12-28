"""`StopTeammate` — the work on the ticket ends (back to Plan or Specs, done, or cancelled): a turn under way in its
chats is stopped, what it changed pushed. Build to Review leaves it running, as the teammate asks for the review."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class StopTeammate(BaseAction):
    kind = FlowActionKind.AGENT
    summary = "Stop the AI teammate's work on the ticket."
    built = True

    #: The stages a teammate works the ticket in.
    WORKED_IN = (TaskStatus.BUILD, *FlowStages.CHECKS)

    def applies(self, step: FlowStep) -> bool:
        return step.source in self.WORKED_IN

    def run(self, step: FlowStep) -> ActionResult:
        from apps.sprints.services.runs.task_run_service import TaskRunService

        turn = TicketChats.live_turn(step.task)
        if turn is None:
            return ActionResult(message='Nothing was running.')
        TaskRunService().stop(actor=None, task=turn.session or step.task)
        return ActionResult(chat=turn.session)
