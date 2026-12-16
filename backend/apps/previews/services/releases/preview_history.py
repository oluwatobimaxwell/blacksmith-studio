"""A project's releases, newest first."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.projects.models import Project

from apps.previews.models import PreviewRelease
from apps.previews.services.errors import PreviewMissing

__all__ = ['PreviewHistory']


class PreviewHistory:
    LIMIT = 20

    def recent(self, project: Project) -> QuerySet[PreviewRelease]:
        return (
            PreviewRelease.objects.filter(environment__project=project)
            .defer('build_log').order_by('-created_at')[:self.LIMIT]
        )

    def find(self, project: Project, release_id: str) -> PreviewRelease:
        release = PreviewRelease.objects.filter(environment__project=project, pk=release_id).first()
        if release is None:
            raise PreviewMissing()
        return release
