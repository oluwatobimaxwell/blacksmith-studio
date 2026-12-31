"""`BaseAction` — one thing Flow does as a ticket enters or leaves a stage, once the move is saved. A stage class
lists its actions in order. Until an action overrides `run`, it only says in the log that it is not built yet."""

from __future__ import annotations

import logging
from typing import ClassVar

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import TaskRun, TaskRunState

logger = logging.getLogger(__name__)

#: The turn's states that count as its work done.
DONE_STATES = (TaskRunState.SUCCEEDED, TaskRunState.NO_CHANGE)


class BaseAction:
    #: A `FlowActionKind`, and one line saying what the action does, for the log.
    kind: ClassVar[str]
    summary: ClassVar[str]
    #: False while `run` is the placeholder below: its runs are recorded as not built.
    built: ClassVar[bool] = False
    #: True when the agent's reply ending is the action's work done: a chat's session stays open after it, for the
    #: next message, so waiting for the session to end would keep the run going for up to an hour.
    done_on_reply: ClassVar[bool] = False
    #: Whether the action runs only on a stage set to run by itself (True), only on one a person works (False), or on
    #: either (None). Checked once per move, as the move queues its actions.
    on_automatic: ClassVar[bool | None] = None
    #: Whether the action asks an agent to take a turn in the ticket's chat. The ticket's agents share that chat, so
    #: such an action waits in the queue while another run waits on its agent, and starts once that one finishes.
    takes_turn: ClassVar[bool] = False

    def applies(self, step: FlowStep) -> bool:
        """Whether this step calls for the action. Most run on every one."""
        return True

    def agent_slug(self) -> str:
        """The agent whose part the action is, named when its ticket goes back to its owner after its run failed; ''
        for an action no agent does."""
        return ''

    def run(self, step: FlowStep) -> ActionResult:
        """Does the action. An agent action returns the chat it started or works in, which its run links to and, when
        `waiting`, finishes with. Raises `ActionRefused` for a reason the person can act on."""
        logger.info('Flow %s: %s is not built yet.', step.task.code, type(self).__name__)
        return ActionResult()

    def turn_ended(self, step: FlowStep, turn: TaskRun) -> ActionResult:
        """The turn this run waited on ended. Its work done: `agent_done`. Stopped or failed: the run fails with the
        turn's message. An action that waited out somebody else's turn can start its own here, and wait again."""
        if turn.state not in DONE_STATES:
            raise ActionRefused(turn.message or 'The agent stopped before it finished.')
        return ActionResult(message=self.agent_done(step))

    def replied(self, step: FlowStep, turn: TaskRun) -> ActionResult | None:
        """The agent this run waits on finished a reply, its session still open: the run's end now when the action is
        `done_on_reply`, else None to keep waiting for the session to end."""
        return ActionResult(message=self.agent_done(step)) if self.done_on_reply else None

    def ticket_changed(self, step: FlowStep) -> ActionResult | None:
        """Something this run may be waiting for was written on the ticket while its turn is still open (a chat's turn
        stays open while messages keep coming): the run's end now, or None to keep waiting for the turn."""
        return None

    def agent_done(self, step: FlowStep) -> str:
        """The agent this run waited on finished its work: what the action does then, and a sentence for the person.
        Raises `ActionRefused` when what the agent left will not do."""
        return ''
