"""`CloseGoal` — the ticket is done, and with it every other ticket of its goal is done or cancelled: the goal is
marked shipped. A goal whose tickets were all cancelled stays open, for someone to drop."""

from __future__ import annotations

from django.db import transaction
from django.template.defaultfilters import pluralize
from django.utils import timezone

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import CLOSED_STATUSES, Goal, GoalState, TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class CloseGoal(BaseAction):
    kind = FlowActionKind.RECORD
    summary = 'Close the goal once its last ticket is done.'
    built = True

    def applies(self, step: FlowStep) -> bool:
        return step.task.goal_id is not None

    def run(self, step: FlowStep) -> ActionResult:
        with transaction.atomic():
            goal = Goal.objects.select_for_update().get(pk=step.task.goal_id)
            if goal.state != GoalState.OPEN:
                return ActionResult(message=f'The goal is already {goal.get_state_display().lower()}.')
            left = goal.tasks.exclude(status__in=CLOSED_STATUSES).count()
            if left:
                return ActionResult(message=f'The goal has {left} more ticket{pluralize(left)} to finish.')
            if not goal.tasks.filter(status=TaskStatus.DONE).exists():
                return ActionResult(message='None of the goal is done, so it stays open.')
            goal.state, goal.closed_at = GoalState.SHIPPED, timezone.now()
            goal.save(update_fields=['state', 'closed_at', 'updated_at'])
        return ActionResult(message=f'The goal "{goal.title}" shipped.')
