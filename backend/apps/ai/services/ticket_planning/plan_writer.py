"""`PlanWriter` — a plan, written down.

The plan arrives validated in shape and in vocabulary; what is left is
the part only the app knows. An assignee handle has to name somebody
still on this project. A ticket whose handle does not resolve is left
unassigned rather than dropped: the work is still the work, and a
sprint short of a ticket is worse than a ticket short of an owner.

The brief goes through `SprintService.set_brief`, the one writer of
that field: it is what stamps who set it and when, and what emits the
event the activity trail shows — tickets laddering up to a brief that,
per the trail, was never set is the alternative. Tasks land finished;
there is no draft state here and nothing to enrich afterwards.
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.sprints.models import Sprint, Task
from apps.sprints.services import (
    ActorContext,
    SprintService,
    TaskDraftSpec,
    TaskService,
)
from services.developer.planning import PlannedTask, SprintPlan

__all__ = ['PlanWriter']

logger = logging.getLogger(__name__)


class PlanWriter:
    def __init__(
        self,
        *,
        tasks: TaskService | None = None,
        sprints: SprintService | None = None,
    ) -> None:
        self._tasks = tasks or TaskService()
        self._sprints = sprints or SprintService()

    @transaction.atomic
    def write(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        plan: SprintPlan,
        assignable: set[str],
    ) -> list[Task]:
        """Persist the sprint the planner came back with, all or none.

        `assignable` is the handles that may take a ticket — the team
        the plan was written for. The brief is written first: every
        ticket claims to ladder up to it, so a sprint that got its
        tickets and not its brief is one nobody can check.
        """
        if plan.writes_brief:
            self._brief(actor, sprint, plan)
        return self._tasks.bulk_create_tasks(
            actor=actor,
            sprint=sprint,
            specs=[self._spec(task, assignable) for task in plan.tasks],
        )

    def _brief(self, actor: ActorContext, sprint: Sprint, plan: SprintPlan) -> None:
        if plan.goal:
            self._sprints.update_sprint(
                actor=actor, sprint=sprint, goal=plan.goal,
            )
        self._sprints.set_brief(actor=actor, sprint=sprint, brief=plan.brief)

    @classmethod
    def _spec(cls, task: PlannedTask, assignable: set[str]) -> TaskDraftSpec:
        return TaskDraftSpec(
            title=task.title,
            short_description=task.description,
            priority=str(task.priority),
            domain=str(task.domain),
            secondary_domains=tuple(str(d) for d in task.secondary_domains),
            assignee_user_id=cls._assignee(task, assignable),
        )

    @staticmethod
    def _assignee(task: PlannedTask, assignable: set[str]) -> int | None:
        handle = (task.assignee or '').strip()
        if not handle:
            return None
        if handle not in assignable:
            logger.warning(
                'sprint planning: dropped assignee %r on %r — not on '
                'the project', handle, task.title,
            )
            return None
        return int(handle)
