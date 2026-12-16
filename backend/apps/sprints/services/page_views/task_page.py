"""`TaskPage` — a chat message sent from a ticket's page, or its studio."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task
from apps.sprints.serializers.task_view import TaskViewSerializer
from apps.sprints.services.page_views import PageView

__all__ = ['TaskPage']


class TaskPage(PageView):
    kind = 'task'
    serializer = TaskViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        task = Task.of_project(project, view.get('task'))
        if task is None:
            return ''
        return f'Sent from ticket {task.label}, which is {task.get_status_display().lower()}.'
