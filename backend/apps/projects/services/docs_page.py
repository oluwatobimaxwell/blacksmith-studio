"""`DocsPage` — a chat message sent from the Docs page."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.page_views import PageView

from apps.projects.models import ProjectDocument
from apps.projects.serializers.docs_view import DocsViewSerializer

__all__ = ['DocsPage']


class DocsPage(PageView):
    kind = 'docs'
    serializer = DocsViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        if view.get('path'):
            return f'Sent from Docs, reading {view["path"]} in the repository.'
        doc = ProjectDocument.objects.filter(project=project, pk=view.get('doc')).only('title').first() if view.get('doc') else None
        return f'Sent from Docs, reading "{doc.title}".' if doc else 'Sent from Docs.'
