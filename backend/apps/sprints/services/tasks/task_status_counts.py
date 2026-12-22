"""How many tickets in a set sit in each status: one aggregate query."""

from __future__ import annotations

from django.db.models import Count, Q, QuerySet

from apps.sprints.models.task import Task, TaskStatus


class TaskStatusCounts:
    """Keyed as `Sprint._STAT_KEYS`: `total`, one key per status, `completed` for done."""

    def of(self, tasks: QuerySet[Task]) -> dict[str, int]:
        return tasks.aggregate(
            total=Count('id'),
            draft=Count('id', filter=Q(status=TaskStatus.DRAFT)),
            todo=Count('id', filter=Q(status=TaskStatus.TODO)),
            in_progress=Count('id', filter=Q(status=TaskStatus.IN_PROGRESS)),
            in_review=Count('id', filter=Q(status=TaskStatus.IN_REVIEW)),
            walkthrough=Count('id', filter=Q(status=TaskStatus.WALKTHROUGH)),
            qa=Count('id', filter=Q(status=TaskStatus.QA)),
            design_review=Count('id', filter=Q(status=TaskStatus.DESIGN_REVIEW)),
            blocked=Count('id', filter=Q(status=TaskStatus.BLOCKED)),
            completed=Count('id', filter=Q(status=TaskStatus.DONE)),
            cancelled=Count('id', filter=Q(status=TaskStatus.CANCELLED)),
        )
