"""`BacklogPage` — a chat message sent from the project's backlog."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.page_views import PageView

__all__ = ['BacklogPage']


class BacklogPage(PageView):
    kind = 'backlog'

    def note(self, project: Any, view: dict[str, Any]) -> str:
        return 'Sent from the backlog, the tickets waiting for a sprint.'
