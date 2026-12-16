"""`SecurityPage` — a chat message sent from the Security center."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.page_views import PageView

__all__ = ['SecurityPage']


class SecurityPage(PageView):
    kind = 'security'

    def note(self, project: Any, view: dict[str, Any]) -> str:
        return 'Sent from the Security center.'
