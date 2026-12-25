"""`DraftWithPlanner` — the planning agent drafts one part of a ticket (its `BaseDraft`) in the ticket's chat, and the
run waits until its turn ends. A turn still under way on the ticket, such as the teammate's stopping, is waited out
first. A part already approved is not drafted again. Each stage's draft action names its
part."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.draft_part_action import DraftPartAction
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class DraftWithPlanner(DraftPartAction):
    kind = FlowActionKind.AGENT

    def run(self, step: FlowStep) -> ActionResult:
        if (busy := TicketChats.wait_on_busy(step.task)) is not None:
            return ActionResult(
                chat=busy.chat,
                waiting=True,
                waits_out=True,
                message='Waiting for the agent at work on the ticket to stop.',
            )
        from apps.ai.team_duties import TeamDuties

        chat = TicketWorkspace().ask(step.task, TeamDuties.planner_slug(), self.draft.brief(step.task))
        return ActionResult(chat=chat, waiting=True)

    def agent_done(self, step: FlowStep) -> str:
        step.task.refresh_from_db()
        draft = self.draft
        if not draft.text(step.task).strip():
            raise ActionRefused(
                f'The planning agent finished without writing the {draft.label}. Write it on the ticket, or move the '
                f'ticket out of {TaskStatus(draft.stage).label} and back to draft it again.'
            )
        return f'The {draft.label} is drafted.'
