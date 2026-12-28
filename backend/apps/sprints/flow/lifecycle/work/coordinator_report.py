"""`CoordinatorReport` — a stage agent's part done, the chat's own agent is told how it ended and tells the person.

Stage agents (the planner, the reviewer, the tester) work in the ticket's chat as sub-agents, each in a session of its
own. The chat's own agent is the one the person talks to: it does not see their sessions, so Flow tells it what came of
each part, in a turn of its own, before the ticket's next action starts. Flow still moves the ticket; the agent only
says what happened and what comes next."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.models import FlowActionRun, TaskStatus
from apps.sprints.models.enums.flow_role import FlowRole
from apps.sprints.services.runs.stage_turn import StageTurn


class CoordinatorReport:
    def applies(self, run: FlowActionRun) -> bool:
        """A run a stage agent worked in the ticket's chat, which has an agent of its own, on a ticket with someone to
        tell."""
        chat, turn = run.chat, run.turn
        if chat is None or turn is None or not chat.agent_slug or run.task.assignee_user_id is None:
            return False
        stage = StageTurn.of(turn)
        return stage is not None and stage.is_stage_part

    def ask(self, run: FlowActionRun, ended: str) -> ActionResult:
        """The chat's own agent asked to tell the person how the part ended (`ended`, in a sentence), once the stage
        agent's session is out of the way."""
        agent = run.chat.agent_slug
        if (waiting := TicketChats.make_room(run.task, agent)) is not None:
            return ActionResult(chat=waiting.chat, waiting=True, waits_out=True, message=ended)
        chat = TicketWorkspace().ask(
            run.task,
            agent,
            self.brief(run, ended),
            role=FlowRole.TEAMMATE,
            asked=f'Tell you how "{run.summary}" went.',
            reports=True,
        )
        return ActionResult(chat=chat, waiting=True, message=ended)

    @staticmethod
    def brief(run: FlowActionRun, ended: str) -> str:
        owner = run.task.assignee_user
        name = owner.first_name or owner.get_username()
        stage = TaskStatus(run.stage).label
        return (
            f'Flow update on {run.task.code}, in {stage}: "{run.summary}" was done by another agent, in a session of '
            f'its own that you cannot see.\n\nHow it ended: {ended or "It finished."}\n\n'
            f'Tell {name} in a sentence or two what happened and what comes next. Flow moves the ticket on by itself: '
            'do not move it, write code or start other work unless they ask.'
        )
