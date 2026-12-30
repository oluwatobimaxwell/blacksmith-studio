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
from apps.sprints.models.enums.flow_role import FlowRole


class DraftWithPlanner(DraftPartAction):
    kind = FlowActionKind.AGENT
    takes_turn = True

    def agent_slug(self) -> str:
        from apps.ai.team_duties import TeamDuties

        return TeamDuties.planner_slug()

    def run(self, step: FlowStep) -> ActionResult:
        planner = self.agent_slug()
        if (waiting := TicketChats.make_room(step.task, planner, FlowRole.PLANNER)) is not None:
            return waiting
        chat = TicketWorkspace().ask(
            step.task, planner, self.draft.brief(step.task), role=FlowRole.PLANNER, asked=self.summary
        )
        return ActionResult(chat=chat, waiting=True)

    def agent_done(self, step: FlowStep) -> str:
        step.task.refresh_from_db()
        draft = self.draft
        if not draft.text(step.task).strip():
            raise ActionRefused(
                f'The planning agent finished without writing the {draft.label}. Write it on the ticket, or move the '
                f'ticket out of {TaskStatus(draft.stage).label} and back to draft it again.'
            )
        return self.written(step)

    def written(self, step: FlowStep) -> str:
        return f'The {self.draft.label} is drafted.'
