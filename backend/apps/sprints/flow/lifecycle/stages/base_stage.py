"""`BaseStage` — one Flow stage: the rules a ticket meets to enter it, and the actions run as one enters and leaves.
One class per stage, in its own folder with its rules and actions, registered with `StageRegistry`."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.flow.lifecycle.work.ticket_owner import TicketOwner
from apps.sprints.models import FlowMoment
from apps.sprints.services.exceptions import TaskMutationError


class BaseStage:
    #: The stage's `TaskStatus`.
    status: ClassVar[str]
    rules: ClassVar[list[type[BaseRule]]] = []
    entering: ClassVar[list[type[BaseAction]]] = []
    leaving: ClassVar[list[type[BaseAction]]] = []
    #: Its work is done in the owner's chat: the person who moves an unowned ticket in takes it.
    needs_owner: ClassVar[bool] = False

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
        if self.needs_owner:
            TicketOwner().take(step)
        FlowActionRunner().queue(self.entering, step, moment=FlowMoment.ENTERED)

    def left(self, step: FlowStep) -> None:
        FlowActionRunner().queue(self.leaving, step, moment=FlowMoment.LEFT)

    def action_named(self, moment: str, name: str) -> BaseAction | None:
        """The action a run names, for the moment it ran at, as the worker finds it again."""
        actions = self.entering if moment == FlowMoment.ENTERED else self.leaving
        return next((cls() for cls in actions if cls.__name__ == name), None)
