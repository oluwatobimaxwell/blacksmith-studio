"""`StageAgentAction` — on an automatic stage, the stage's agent does the owner's part in the ticket's chat and decides
how the ticket goes on: it moves it on itself, sends it back to Build with what to fix, or hands it to its owner. The
run ends when the ticket moves or is handed back; an agent that stops having done neither has failed. Each time the
ticket comes back to the stage is a round, and on the last the agent hands it back rather than sending it to Build
again, so nothing loops. An agent that stops without doing either is handed back for it, so the owner is told why and
nothing waits on a run that ended. Each stage's action names its stage, its agent and its brief."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import DONE_STATES, BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import UNBLOCK, TicketWorkspace
from apps.sprints.models import TaskRun, TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class StageAgentAction(BaseAction):
    kind = FlowActionKind.AGENT
    built = True
    done_on_reply = True
    takes_turn = True
    on_automatic = True

    MOST_ROUNDS = 3
    #: Where the owner of a ticket handed back for an agent that stopped looks first.
    LOOK = 'Its chat shows how far it got and where it stopped.'
    #: Said at the end of every brief: a person may talk with the agent while it works (`StageConversation`).
    TALK = (
        'A person may write to you in this chat while you work. Answer them and do what they ask. Asked to pause, '
        'stop where you are, say where you stopped, and wait for their next message. Asked to carry on, pick up where '
        'you left off. Asked to move the ticket on, finish what you are doing and move it, or say why its stage will '
        'not let it go yet.'
    )
    #: The stage whose owner's part the agent does, and the agent's name in the messages.
    stage: str
    who: str

    def agent_slug(self) -> str:
        raise NotImplementedError

    def brief(self, step: FlowStep, *, round_: int) -> str:
        raise NotImplementedError

    def done(self, step: FlowStep) -> str | None:
        """The agent's part done with the ticket still in the stage, in a sentence, or None. Most move it on."""
        return None

    def moved_on(self, step: FlowStep) -> str:
        """What the person reads when the ticket left the stage forward."""
        return f'The ticket moved on to {step.task.get_status_display()}.'

    def unfinished(self, step: FlowStep) -> str:
        """Why the run failed when the agent stopped with the ticket still in the stage and its part not done."""
        raise NotImplementedError

    def run(self, step: FlowStep) -> ActionResult:
        agent = self.agent_slug()
        if (waiting := TicketChats.make_room(step.task, agent, self.who)) is not None:
            return waiting
        brief = f'{self.brief(step, round_=self._round(step))}\n\n{self.TALK}'
        return ActionResult(
            chat=TicketWorkspace().ask(step.task, agent, brief, role=self.who, asked=self.summary), waiting=True
        )

    def replied(self, step: FlowStep, turn: TaskRun) -> ActionResult | None:
        """Its agent finished a reply: while a person talks with it, its part waits for them rather than ending."""
        return None if self._waits_for_person(step, turn) else super().replied(step, turn)

    def turn_ended(self, step: FlowStep, turn: TaskRun) -> ActionResult:
        """Its session closed: while a person talks with its agent, its part goes on waiting in the chat, for the next
        turn their message starts there (`StageConversation.queue_turn`)."""
        if turn.state in DONE_STATES and self._waits_for_person(step, turn):
            return ActionResult(chat=turn.session, waiting=True)
        return super().turn_ended(step, turn)

    def _waits_for_person(self, step: FlowStep, turn: TaskRun) -> bool:
        """A person has written to the agent since its brief, and the ticket still waits in the stage."""
        from apps.sprints.flow.lifecycle.work.stage_conversation import StageConversation

        talking = turn.session_id is not None and StageConversation.is_talking(turn.session_id, self.who)
        return talking and self._settled(step) is None

    def agent_done(self, step: FlowStep) -> str:
        if (settled := self._settled(step)) is not None:
            return settled
        why = self.unfinished(step)
        TicketWorkspace.hand_back(step.task, self.agent_slug(), f'{why} {self.LOOK} {UNBLOCK}')
        raise ActionRefused(why)

    def ticket_changed(self, step: FlowStep) -> ActionResult | None:
        settled = self._settled(step)
        return ActionResult(message=settled) if settled is not None else None

    def _settled(self, step: FlowStep) -> str | None:
        """How the run ended, or None while the ticket waits in the stage with the agent's part not done."""
        task = step.task
        task.refresh_from_db(fields=['status', 'blocked_by_agent_slug'])
        if task.blocked_by_agent_slug:
            return f'The {self.who} handed the ticket back to its owner.'
        if task.status == TaskStatus.BUILD:
            return f'The {self.who} sent the ticket back to Build.'
        if task.status != self.stage:
            return self.moved_on(step)
        return self.done(step)

    def _round(self, step: FlowStep) -> int:
        """Which time the agent is asked about this ticket in this stage, this one counted."""
        return step.task.flow_action_runs.filter(action=type(self).__name__).count()
