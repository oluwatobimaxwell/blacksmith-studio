"""`MemberWorkRows` — what each member of a page is doing: the task they are on now, and the tasks they finished and
pull requests merged over the window. Three reads for the page, whatever the size of the workspace."""

from __future__ import annotations

from django.db.models import Case, Count, IntegerField, Value, When

from apps.organizations.services.member_work.member_task import MemberTask


class MemberWorkRows:
    def attach(self, *, org_id, rows: list, since) -> list:
        from apps.github.models import PullRequest
        from apps.sprints.models import Task, TaskStatus

        user_ids = [row.user_id for row in rows if row.user_id is not None]
        tasks = Task.objects.filter(sprint__project__organization_id=org_id, assignee_user_id__in=user_ids)
        current = self._current(tasks)
        done = dict(
            tasks.filter(status=TaskStatus.DONE, completed_at__gte=since)
            .values_list('assignee_user_id').annotate(n=Count('id'))
        )
        merged = dict(
            PullRequest.objects.filter(project__organization_id=org_id, merged_at__gte=since, task__assignee_user_id__in=user_ids)
            .values_list('task__assignee_user_id').annotate(n=Count('id'))
        )
        for row in rows:
            row.current_task = current.get(row.user_id)
            row.tasks_done = done.get(row.user_id, 0)
            row.prs_merged = merged.get(row.user_id, 0)
        return rows

    @staticmethod
    def _current(tasks) -> dict:
        """Each member's task on now, one row each: one being written before one in review, the most recently moved
        first."""
        from apps.sprints.models import BUILDING_STATUSES, UNDERWAY_STATUSES

        current = (
            tasks.filter(status__in=UNDERWAY_STATUSES)
            .select_related('sprint__project')
            .only('id', 'code', 'title', 'status', 'completed_at', 'assignee_user_id', 'sprint_id', 'sprint__project__id', 'sprint__project__name')
            .annotate(writing=Case(When(status__in=BUILDING_STATUSES, then=Value(0)), default=Value(1), output_field=IntegerField()))
            .order_by('assignee_user_id', 'writing', '-updated_at')
            .distinct('assignee_user_id')
        )
        return {task.assignee_user_id: MemberTask.read(task) for task in current}
