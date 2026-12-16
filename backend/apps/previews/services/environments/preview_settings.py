"""What the project's people may change about their preview."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.models import PreviewEnvironment
from apps.previews.services.environments.preview_environments import PreviewEnvironments

__all__ = ['PreviewSettings']


class PreviewSettings:
    def update(self, project: Project, *, auto_deploy: bool) -> PreviewEnvironment:
        environment = PreviewEnvironments.require(project)
        environment.auto_deploy = auto_deploy
        environment.save(update_fields=['auto_deploy', 'updated_at'])
        return environment
