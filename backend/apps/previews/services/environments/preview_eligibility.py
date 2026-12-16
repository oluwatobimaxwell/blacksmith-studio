"""Which projects may have a preview. Blueprint projects, for now."""

from __future__ import annotations

from apps.projects.models import Project, ProjectStatus

from apps.previews.models import PreviewEnvironment
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.recipes import RecipeResolver

__all__ = ['PreviewEligibility']


class PreviewEligibility:
    def __init__(self, config: PreviewConfig | None = None, resolver: RecipeResolver | None = None) -> None:
        self._config = config or PreviewConfig.load()
        self._resolver = resolver or RecipeResolver()

    def allows(self, project: Project) -> bool:
        return self.reason(project) == ''

    def reason(self, project: Project) -> str:
        """Empty when the project may have one; otherwise what it lacks.
        Whether the plan allows it is `PreviewPlan`'s question."""
        if not self._config.available:
            return PreviewMessages.NOT_AVAILABLE
        if project.status != ProjectStatus.ACTIVE:
            return PreviewMessages.ARCHIVED
        if not project.repo_full_name:
            return PreviewMessages.NO_REPOSITORY
        if self._resolver.for_project(project) is None:
            return PreviewMessages.NOT_BUILDABLE
        if PreviewEnvironment.objects.filter(project=project, database_full_at__isnull=False).exists():
            return PreviewMessages.DATABASE_FULL
        return ''
