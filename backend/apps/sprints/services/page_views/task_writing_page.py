"""`TaskWritingPage` — a chat message sent from a task open in its editor, new or saved."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Sprint, Task
from apps.sprints.serializers.task_writing_view import TaskWritingViewSerializer
from apps.sprints.services.page_views import PageView

__all__ = ['TaskWritingPage']


class TaskWritingPage(PageView):
    kind = 'task_writing'
    serializer = TaskWritingViewSerializer

    @staticmethod
    def open(project: Any, view: dict[str, Any]) -> tuple[Sprint, Task | None] | None:
        """The task open in its editor, as `(sprint, task)`: `task` is None for one not saved yet. None when its sprint
        is not on the project."""
        task = Task.of_project(project, view.get('task'))
        sprint = task.sprint if task is not None else Sprint.of_project(project, view.get('sprint'))
        return (sprint, task) if sprint is not None else None

    def note(self, project: Any, view: dict[str, Any]) -> str:
        found = self.open(project, view)
        if found is None:
            return ''
        sprint, task = found
        if task is not None:
            return f'Sent from the editor of ticket {task.label}. `update_task` writes into it, for them to save.'
        return f'Sent from the editor of a new ticket on Sprint {sprint.number:02d}. `update_task` writes into it, for them to save.'
