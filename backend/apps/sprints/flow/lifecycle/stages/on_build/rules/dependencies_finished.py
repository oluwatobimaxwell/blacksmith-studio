"""`DependenciesFinished` — a ticket moves to Build once the tickets it waits on are finished or cancelled."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.models import CLOSED_STATUSES, TaskDependency
from apps.sprints.services.exceptions import TaskMutationError


class DependenciesFinished(BaseRule):
    readiness = True

    def check(self, step: FlowStep) -> None:
        unfinished = TaskDependency.objects.filter(task=step.task).exclude(depends_on__status__in=CLOSED_STATUSES)
        if unfinished.exists():
            codes = ', '.join(unfinished.values_list('depends_on__code', flat=True))
            raise TaskMutationError(f'This ticket waits on {codes}. Finish or cancel those first.')
