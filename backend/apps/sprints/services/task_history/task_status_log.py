from __future__ import annotations

from collections.abc import Iterable

from apps.sprints.models import Task, TaskStatusChange


class TaskStatusLog:
    """Writes a ticket's status history: called wherever a ticket is created or its status is written. A Flow board
    whose tickets moved may have room in Build now (`FlowAutoPull`)."""

    def record(self, task: Task, *, from_status: str = '') -> None:
        self.record_many([task], from_status=from_status)

    def record_many(self, tasks: Iterable[Task], *, from_status: str = '') -> None:
        from apps.sprints.flow.services.flow_auto_pull import FlowAutoPull

        tasks = list(tasks)
        TaskStatusChange.objects.bulk_create(
            TaskStatusChange(task=task, from_status=from_status, to_status=task.status) for task in tasks
        )
        for project in {task.sprint.project_id: task.sprint.project for task in tasks}.values():
            FlowAutoPull.after_change(project)
