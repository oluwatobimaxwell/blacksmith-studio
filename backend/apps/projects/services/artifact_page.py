"""`ArtifactPage` — a message asked from inside an artifact, in a chat nobody reads."""

from __future__ import annotations

from typing import Any

from apps.projects.models import ProjectDocument
from apps.projects.serializers.artifact_view import ArtifactViewSerializer
from apps.sprints.services.chats.artifact_chats import ARTIFACT_VIEW
from apps.sprints.services.page_views import PageView

__all__ = ['ArtifactPage']


class ArtifactPage(PageView):
    kind = ARTIFACT_VIEW
    serializer = ArtifactViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        doc = ProjectDocument.objects.filter(project=project, pk=view.get('doc')).only('title').first()
        if doc is None:
            return ''
        return (
            f'Asked from inside the artifact "{doc.title}" ({doc.pk}), in a chat nobody reads. Read the artifact with '
            'its tools, make the change asked for in it, then end your turn with one short line on what you changed. A '
            'skill run from here writes into this artifact, never a new one. '
            'Reply in a comment only when this message names one; any other ask has no comment to answer. The artifact '
            'and this message are all there is: never look for more in the sandbox, its files or earlier sessions. '
            'Never ask a question here; when something is unclear, make the most sensible change and say what you '
            'assumed in that last line.'
        )
