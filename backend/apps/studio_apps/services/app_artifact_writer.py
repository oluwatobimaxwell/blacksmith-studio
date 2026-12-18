"""`AppArtifactWriter` — an app making and changing artifacts of its project, as the person its token acts for."""

from __future__ import annotations

from typing import Any

from apps.projects.models import DocumentKind, ProjectDocument
from apps.projects.serializers import ProjectDocumentSerializer
from apps.projects.services import DocumentWriter
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppArtifactWriter']


class AppArtifactWriter:
    """Through `ProjectDocumentSerializer` and `DocumentWriter`, so each type checks what an app writes as it checks a
    person's, and it is saved as theirs. An app's artifacts are of the kind "Other", of which a project has many."""

    def __init__(self, caller: AppCaller, request: Any) -> None:
        self._caller = caller
        self._context = {'request': request, 'project': caller.project}

    def create(self, data: dict) -> ProjectDocument:
        written = ProjectDocumentSerializer(data={**data, 'kind': DocumentKind.OTHER}, context=self._context)
        written.is_valid(raise_exception=True)
        return DocumentWriter.create(written, self._caller.user, project=self._caller.project)

    def update(self, document: ProjectDocument, data: dict) -> ProjectDocument:
        written = ProjectDocumentSerializer(document, data=data, partial=True, context=self._context)
        written.is_valid(raise_exception=True)
        return DocumentWriter.update(written, self._caller.user)
