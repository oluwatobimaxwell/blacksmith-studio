"""`TaskDocument` — one task saved whole from its document."""

from __future__ import annotations

from django.db import transaction

from apps.projects.access import ProjectAccess

from apps.sprints.models import Sprint, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.sprint_studio import PlanLinks, PlannedTask, PlanTasks

__all__ = ['TaskDocument', 'UNCHANGED']

#: A field the page did not send, so it is left as it is.
UNCHANGED = object()


class TaskDocument:
    """The page sends the task as it reads: its fields and the tasks on its sprint it waits on, saved in one go. A new
    task goes last on its sprint, and a draft while the sprint is one."""

    def __init__(self, tasks: PlanTasks | None = None, links: PlanLinks | None = None) -> None:
        self._tasks = tasks or PlanTasks()
        self._links = links or PlanLinks()

    @transaction.atomic
    def add(
        self, *, actor: ActorContext, sprint: Sprint, task: PlannedTask, needs_design_review: object = UNCHANGED,
    ) -> Task:
        return self._write(actor=actor, sprint=sprint, task=task, existing={}, needs_design_review=needs_design_review)

    @transaction.atomic
    def save(
        self, *, actor: ActorContext, task: Task, planned: PlannedTask, needs_design_review: object = UNCHANGED,
    ) -> Task:
        return self._write(
            actor=actor, sprint=task.sprint, task=planned, existing={str(task.pk): task},
            needs_design_review=needs_design_review,
        )

    def _write(
        self, *, actor: ActorContext, sprint: Sprint, task: PlannedTask, existing: dict[str, Task],
        needs_design_review: object = UNCHANGED,
    ) -> Task:
        from apps.sprints.services.checks.design_review_service import DesignReviewService

        ProjectAccess.require_can_manage_sprints(actor.user, sprint.project)
        self._tasks.require_on_roster(sprint, [task])
        saved = self._tasks.write(actor=actor, sprint=sprint, item=task, existing=existing)
        self._links.replace_for(actor=actor, task=saved, waits_on=list(task.depends_on))
        if needs_design_review is not UNCHANGED:
            # Whether it goes through design review: needed, not, or (None) as its kind of work says.
            DesignReviewService().set_needed(saved, needs_design_review)
        return Task.objects.select_related('sprint', 'sprint__project', 'assignee_user').get(pk=saved.pk)
