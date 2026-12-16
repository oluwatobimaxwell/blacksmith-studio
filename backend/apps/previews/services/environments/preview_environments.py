"""A project's environment, found or refused."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment
from apps.previews.services.errors import PreviewMissing

__all__ = ['PreviewEnvironments']


class PreviewEnvironments:
    @staticmethod
    def running_ref(project_id) -> str | None:
        """The host's name for the project's preview while a release of it runs, awake."""
        running = (
            PreviewEnvironment.objects
            .filter(project_id=project_id, live_release__isnull=False)
            .exclude(state=PreviewState.SLEEPING)
            .only('id')
            .first()
        )
        return running.ref if running else None

    @staticmethod
    def find(project: Project) -> PreviewEnvironment | None:
        return (
            PreviewEnvironment.objects
            .filter(project=project)
            .select_related('live_release')
            .defer('live_release__build_log')
            .first()
        )

    @classmethod
    def require(cls, project: Project) -> PreviewEnvironment:
        environment = cls.find(project)
        if environment is None:
            raise PreviewMissing()
        return environment
