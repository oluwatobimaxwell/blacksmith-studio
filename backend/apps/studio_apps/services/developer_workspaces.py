"""`DeveloperWorkspaces` — where a person may manage apps, and so approve the apps CLI: team workspaces, as apps are
only there."""

from __future__ import annotations

from apps.organizations.models import Organization
from apps.organizations.workspace.workspace import Workspace
from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.org.can_manage_apps import CanManageApps

__all__ = ['DeveloperWorkspaces']


class DeveloperWorkspaces:
    def __init__(self, user) -> None:
        self._user = user
        self._can = Capabilities.for_user(user)

    def all(self) -> list[Organization]:
        """The workspaces they belong to and may manage apps in, by name."""
        belongs = Organization.objects.where_user_belongs(self._user).order_by('name')
        return [organization for organization in belongs if self.manages(organization)]

    def manages(self, organization: Organization) -> bool:
        return Workspace(organization).is_team and self._can.allows(CanManageApps.slug, organization=organization)
