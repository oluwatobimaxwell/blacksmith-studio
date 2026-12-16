"""`SprintPage` — a chat message sent from a sprint's page."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Sprint
from apps.sprints.serializers.sprint_view import SprintViewSerializer
from apps.sprints.services.page_views import PageView

__all__ = ['SprintPage']


class SprintPage(PageView):
    kind = 'sprint'
    serializer = SprintViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        sprint = Sprint.of_project(project, view.get('sprint'))
        if sprint is None:
            return ''
        return f'Sent from the page of Sprint {sprint.number:02d}, "{sprint.name}", which is {sprint.get_status_display().lower()}.'
