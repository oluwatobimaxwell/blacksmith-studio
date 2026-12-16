"""`CodebasePage` — a chat message sent from the project's codebase."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.page_views import PageView

__all__ = ['CodebasePage']


class CodebasePage(PageView):
    kind = 'codebase'

    def note(self, project: Any, view: dict[str, Any]) -> str:
        return 'Sent from the codebase.'
