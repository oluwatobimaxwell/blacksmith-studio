"""Taking a project's preview down for good.

Deleting the row is the whole act: `signals` removes the containers,
the database volume and the images from the host once it commits. A
later deploy starts a new environment at a new address.
"""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.services.environments.preview_environments import PreviewEnvironments

__all__ = ['PreviewRemoval']


class PreviewRemoval:
    def remove(self, project: Project) -> None:
        PreviewEnvironments.require(project).delete()
