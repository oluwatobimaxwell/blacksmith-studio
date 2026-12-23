"""`SprintPlan` — a sprint saved whole from the sprint plan."""

from __future__ import annotations

from datetime import date

from django.db import transaction
from django.utils import timezone

from apps.projects.access import ProjectAccess

from apps.sprints.models import Sprint
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.sprint_studio.plan_links import PlanLinks
from apps.sprints.services.sprint_studio.plan_tasks import PlanTasks
from apps.sprints.services.sprint_studio.planned_task import PlannedTask
from apps.sprints.services.sprint_studio.sprint_studio import SprintStudio

__all__ = ['SprintPlan']


class SprintPlan:
    """The plan sends the sprint as it reads on screen: its fields, every
    task in order, and what each waits on. Saved in one go, so the sprint is
    never left half the old plan and half the new."""

    def __init__(
        self,
        studio: SprintStudio | None = None,
        tasks: PlanTasks | None = None,
        links: PlanLinks | None = None,
    ) -> None:
        self._studio = studio or SprintStudio()
        self._tasks = tasks or PlanTasks()
        self._links = links or PlanLinks()

    @transaction.atomic
    def save(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        name: str,
        goal: str,
        brief: str,
        start_date: date,
        end_date: date,
        tasks: list[PlannedTask],
    ) -> Sprint:
        from apps.sprints.services.work_fence import WorkFence

        ProjectAccess.require_can_manage_sprints(actor.user, sprint.project)
        WorkFence.hold(sprint.project_id)
        sprint = Sprint.objects.select_for_update(of=('self',)).select_related('project').get(pk=sprint.pk)
        self._studio.write(
            actor=actor,
            sprint=sprint,
            name=name,
            goal=goal,
            brief=brief,
            start_date=start_date,
            end_date=end_date,
        )
        rows = self._tasks.sync(actor=actor, sprint=sprint, planned=tasks)
        self._links.replace(actor=actor, sprint=sprint, rows=rows, planned=tasks)
        # Moves on every save, tasks included: the plan reads it as when the sprint was last saved.
        Sprint.objects.filter(pk=sprint.pk).update(updated_at=timezone.now())
        return Sprint.objects.select_related('project').get(pk=sprint.pk)
