from __future__ import annotations

from typing import TYPE_CHECKING

from apps.organizations.enums import OrganizationKind

from apps.projects.models.project import ProjectMode

if TYPE_CHECKING:
    from apps.organizations.models import Organization

    from apps.projects.models import Project

__all__ = ['WorkspaceProjectMode']


class WorkspaceProjectMode:
    """A workplace's projects are always professional.

    The mode is chosen per project, except where the workspace has
    already answered it: a team's or a hiring workspace's project is
    somebody's job. Applied when a project is saved, and to every
    project of a workspace whose kind staff change."""

    def apply(self, project: 'Project') -> None:
        if OrganizationKind(project.organization.kind).is_workplace:
            project.mode = ProjectMode.PROFESSIONAL

    def align(self, organization: 'Organization') -> int:
        if not OrganizationKind(organization.kind).is_workplace:
            return 0
        from apps.projects.models import Project

        return (
            Project.objects.filter(organization=organization)
            .exclude(mode=ProjectMode.PROFESSIONAL)
            .update(mode=ProjectMode.PROFESSIONAL)
        )
