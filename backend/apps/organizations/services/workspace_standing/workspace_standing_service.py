from __future__ import annotations

from typing import TYPE_CHECKING

from apps.organizations.enums import ManagerStatus, OrganizationKind, WorkspaceRole
from apps.organizations.models import OrganizationManager
from apps.organizations.services.workspace_standing.workspace_standing import WorkspaceStanding
from apps.projects.project_people import ProjectPeople

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['WorkspaceStandingService']


class WorkspaceStandingService:
    """Who a person is in the workspace a project lives in.

    A role on this project comes first, so a candidate is a candidate
    even if they also hold a manager row somewhere in the same
    workspace. Then a manager row; anyone else is a school's
    student or a team's member."""

    def for_project(self, *, user, project: 'Project') -> WorkspaceStanding:
        organization = project.organization
        kind = OrganizationKind(organization.kind)
        if kind == OrganizationKind.PERSONAL:
            return self._standing(organization, WorkspaceRole.OWN)
        own_role = ProjectPeople.current().role_of(user, project)
        if own_role is not None:
            return self._standing(organization, own_role)
        manager = (
            OrganizationManager.objects
            .filter(organization=organization, user=user, status=ManagerStatus.ACTIVE)
            .values_list('role', flat=True)
            .first()
        )
        if manager is not None:
            return self._standing(organization, WorkspaceRole.MANAGER, manager)
        role = WorkspaceRole.STUDENT if kind == OrganizationKind.SCHOOL else WorkspaceRole.MEMBER
        return self._standing(organization, role)

    @staticmethod
    def _standing(organization, role: WorkspaceRole, manager_role: str = '') -> WorkspaceStanding:
        return WorkspaceStanding(
            workspace_name=organization.name, kind=organization.kind, role=role, manager_role=manager_role,
        )
