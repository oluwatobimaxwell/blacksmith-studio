"""`HandBackFindings` — a ticket sent back from Review, Test or Deploy: its owner's chat on it takes a turn, whose brief
carries the review's findings and the test cases that failed, so the teammate picks the work up where it was. A session
still open on the ticket is ended and waited out first, as a new turn only starts once none is. Only the current
owner's chat, and only as a message to it would be (a repository to push to, credit to pay the reply); a ticket whose
owner has no chat on it (it changed hands) has its teammate started in a new one (`StartTeammate`). A turn that cannot
start hands the ticket to its owner, saying why."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import RESTART, TicketWorkspace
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
        from apps.sprints.flow.lifecycle.stages.on_build.actions.start_teammate import StartTeammate
        from apps.sprints.services.chats.project_session_service import ProjectSessionService
        from apps.sprints.services.runs.stage_turn import StageTurn
        from apps.sprints.services.runs.task_run_service import TaskRunService
        from apps.sprints.utils.enums import TaskRunKind
        from utils.refusal import Refusal

        task = step.task
        if (waiting := TicketChats.make_room(task, None)) is not None:
            return waiting
        chat = TicketWorkspace().find(task)
        if chat is None:
            return StartTeammate().run(step)
        try:
            ProjectSessionService.require_sendable(chat.project, chat.user)
            TaskRunService().queue(
                chat, TaskRunKind.TURN, agent_slug=chat.agent_slug, flow=StageTurn.teammate(task, chat.agent_slug)
            )
        except Refusal as refused:
            why = f'The teammate could not start on the findings. {refused.said}'
            TicketWorkspace.hand_back(task, chat.agent_slug, f'{why} {RESTART}')
            raise ActionRefused(why) from refused
        return ActionResult(chat=chat, waiting=True)
