"""`SprintWritingPage` — a chat message sent from a sprint's plan open in its editor."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Sprint
from apps.sprints.serializers.sprint_view import SprintViewSerializer
from apps.sprints.services.page_views import PageView

__all__ = ['SprintWritingPage']


class SprintWritingPage(PageView):
    kind = 'sprint_writing'
    serializer = SprintViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        sprint = Sprint.of_project(project, view.get('sprint'))
        if sprint is None:
            return ''
        return (
            f'Sent from the plan of Sprint {sprint.number:02d}, "{sprint.name}", open in its editor. `update_sprint`, '
            '`add_task`, `update_task` and `remove_task` write into it, for them to save.'
        )
