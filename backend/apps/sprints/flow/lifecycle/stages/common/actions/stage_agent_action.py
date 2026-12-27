"""`StageAgentAction` — on an automatic stage, the stage's agent does the owner's part in the ticket's chat and decides
how the ticket goes on: it moves it on itself, sends it back to Build with what to fix, or hands it to its owner. The
run ends when the ticket moves or is handed back; an agent that stops having done neither has failed. Each time the
ticket comes back to the stage is a round, and on the last the agent hands it back rather than sending it to Build
again, so nothing loops. An agent that stops without doing either is handed back for it, so the owner is told why and
nothing waits on a run that ended. Each stage's action names its stage, its agent and its brief."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class StageAgentAction(BaseAction):
    kind = FlowActionKind.AGENT
    built = True
    done_on_reply = True
    on_automatic = True

    MOST_ROUNDS = 3
    #: Where the owner of a ticket handed back for an agent that stopped looks first.
    LOOK = 'Its chat shows how far it got and where it stopped.'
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
        if (waiting := TicketChats.make_room(step.task, agent)) is not None:
            return waiting
        brief = self.brief(step, round_=self._round(step))
        return ActionResult(chat=TicketWorkspace().ask(step.task, agent, brief, role=self.who, asked=self.summary), waiting=True)

    def agent_done(self, step: FlowStep) -> str:
        if (settled := self._settled(step)) is not None:
            return settled
        why = self.unfinished(step)
        self._hand_back(step, why)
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

    def _hand_back(self, step: FlowStep, why: str) -> None:
        """To its owner, in the agent's name, saying where to look: the stage waits on a person now."""
        from apps.sprints.flow.services.flow_block import FlowBlock
        from apps.sprints.services.actor import ActorContext

        task = step.task
        if task.assignee_user is None:
            return
        actor = ActorContext(user=task.assignee_user, agent_slug=self.agent_slug())
        FlowBlock().hand_back(actor=actor, task=task, reason=f'{why} {self.LOOK}')

    def _round(self, step: FlowStep) -> int:
        """Which time the agent is asked about this ticket in this stage, this one counted."""
        return step.task.flow_action_runs.filter(action=type(self).__name__).count()
