"""`BaseStage` — one Flow stage: the rules a ticket meets to enter it, and the actions run as one enters and leaves.
One class per stage, in its own folder with its rules and actions, registered with `StageRegistry`."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.models import FlowMoment
from apps.sprints.services.exceptions import TaskMutationError


class BaseStage:
    #: The stage's `TaskStatus`.
    status: ClassVar[str]
    rules: ClassVar[list[type[BaseRule]]] = []
    entering: ClassVar[list[type[BaseAction]]] = []
    leaving: ClassVar[list[type[BaseAction]]] = []

    def check(self, step: FlowStep) -> None:
        """Every rule, in order: the first that refuses raises. `force` skips the ones it takes a move past."""
        for rule in self.rules:
            if not (step.move.force and rule.forced_past):
                rule().check(step)

    def ready(self, step: FlowStep) -> bool:
        """Whether the ticket has what the stage needs, room and checks aside."""
        try:
            for rule in self.rules:
                if rule.readiness:
                    rule().check(step)
        except TaskMutationError:
            return False
        return True

    def entered(self, step: FlowStep) -> None:
        FlowActionRunner().after_commit(self.entering, step, stage=self.status, moment=FlowMoment.ENTERED)

    def left(self, step: FlowStep) -> None:
        FlowActionRunner().after_commit(self.leaving, step, stage=self.status, moment=FlowMoment.LEFT)
