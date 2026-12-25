from __future__ import annotations

from collections.abc import Iterable

from apps.sprints.models import Task, TaskStatusChange


class TaskStatusLog:
    """Writes a ticket's status history: called wherever a ticket is created or its status is written."""

    def record(self, task: Task, *, from_status: str = '') -> None:
        self.record_many([task], from_status=from_status)

    def record_many(self, tasks: Iterable[Task], *, from_status: str = '') -> None:
        tasks = list(tasks)
        TaskStatusChange.objects.bulk_create(
            TaskStatusChange(task=task, from_status=from_status, to_status=task.status) for task in tasks
        )
