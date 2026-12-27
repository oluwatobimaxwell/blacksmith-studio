"""`MyTasks` — the tickets assigned to one person on a project."""

from __future__ import annotations

from typing import Any

from django.db.models import Case, F, IntegerField, QuerySet, Value, When

from apps.projects.project_extras import ProjectExtras
from apps.sprints.models import BUILDING_STATUSES, REVIEWING_STATUSES, Sprint, Task, TaskStatus
from apps.sprints.task_extras import TaskExtras

__all__ = ['MyTasks']


class MyTasks:
    """Someone's tickets on a project, open or done. Open work comes first,
    most urgent first: a walkthrough, where a reviewer is waiting for
    their answer, then what is moving, then what waits on review, then
    what is stuck, then what is queued. Done work follows, most recently
    finished first. Drafts are not ready to be anybody's yet and cancelled
    work is nobody's, so neither is listed."""

    OPEN = 'open'
    DONE = 'done'

    OPEN_STATUSES = (
        TaskStatus.IN_PROGRESS,
        TaskStatus.WALKTHROUGH,
        TaskStatus.QA,
        TaskStatus.DESIGN_REVIEW,
        TaskStatus.IN_REVIEW,
        TaskStatus.BLOCKED,
        TaskStatus.TODO,
        TaskStatus.BUILD,
        TaskStatus.REVIEW,
        TaskStatus.TEST,
        TaskStatus.DEPLOY,
    )
    STATUSES = {
        OPEN: OPEN_STATUSES,
        DONE: (TaskStatus.DONE,),
        None: (*OPEN_STATUSES, TaskStatus.DONE),
    }
    URGENCY = Case(
        When(status=TaskStatus.WALKTHROUGH, then=Value(0)),
        When(status=TaskStatus.QA, then=Value(0)),
        When(status=TaskStatus.DESIGN_REVIEW, then=Value(0)),
        When(status=TaskStatus.DEPLOY, then=Value(0)),
        When(status__in=BUILDING_STATUSES, then=Value(1)),
        When(status__in=REVIEWING_STATUSES, then=Value(2)),
        When(status=TaskStatus.BLOCKED, then=Value(3)),
        When(status=TaskStatus.TODO, then=Value(4)),
        default=Value(5),
        output_field=IntegerField(),
    )

    def query(
        self,
        user_id: Any,
        project_id: Any,
        *,
        state: str | None = None,
        current_sprint: bool = False,
        sprint_id: Any = None,
        status: str | None = None,
    ) -> QuerySet[Task]:
        """`state`: `open`, `done`, or both when omitted. `current_sprint`:
        only the project's sprint in progress. `sprint_id`: one sprint.
        `status`: one status, narrowing `state` further."""
        tasks = Task.objects.filter(
            assignee_user_id=user_id,
            sprint__project_id=project_id,
            status__in=self.STATUSES[state],
        )
        if current_sprint:
            tasks = tasks.filter(Sprint.takes_work_q('sprint__'))
        if sprint_id:
            tasks = tasks.filter(sprint_id=sprint_id)
        if status:
            tasks = tasks.filter(status=status)
        return self._ordered(tasks)

    def open_now(self, user_id: Any, project_id: Any) -> QuerySet[Task]:
        """What the sidebar lists: open work in the sprint in progress, and in the backlog."""
        return self.query(user_id, project_id, state=self.OPEN, current_sprint=True)

    def open_in_organization(self, user_id: Any, organization_id: Any) -> QuerySet[Task]:
        """Open work in every sprint in progress, and every backlog, across one workspace,
        in the same order, so its first ticket is the most urgent one
        anywhere in it."""
        return self._ordered(Task.objects.filter(
            Sprint.takes_work_q('sprint__'),
            assignee_user_id=user_id,
            sprint__project__organization_id=organization_id,
            status__in=self.OPEN_STATUSES,
        ))

    def _ordered(self, tasks: QuerySet[Task]) -> QuerySet[Task]:
        return (
            tasks
            .select_related(
                'sprint', 'sprint__project', *ProjectExtras.related('sprint__project'), 'assignee_user', 'created_by_user',
            )
            .prefetch_related(*TaskExtras.prefetches())
            .annotate(_urgency=self.URGENCY)
            .order_by('_urgency', F('completed_at').desc(nulls_last=True), 'order', 'created_at')
        )
