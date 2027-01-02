"""`StageHasRoom` — a stage with a limit takes a ticket only while it holds fewer. Counted under the board's lock."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.flow.lifecycle.rules.over_limit import OverLimit
from apps.sprints.flow.services.flow_limits import FlowLimits
from apps.sprints.flow.services.stage_full import StageFull
from apps.sprints.models import Task


class StageHasRoom(BaseRule):
    def check(self, step: FlowStep) -> None:
        task = step.task
        if OverLimit.allowed(task, step.source, step.target, force=step.move.force):
            return
        limit = FlowLimits(task.sprint.project).of(step.target)
        if limit is None:
            return
        holding = Task.objects.filter(sprint_id=task.sprint_id, status=step.target).exclude(pk=task.pk)
        count = holding.count()
        if count >= limit.limit:
            tickets = list(holding.order_by('updated_at').values_list('code', flat=True))
            raise StageFull(stage=step.target, count=count, limit=limit.limit, tickets=tickets, source=step.source)
