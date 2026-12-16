from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from django.conf import settings

from utils.instance import Instance, InstanceApp, InstanceValues
from utils.url_path import join_url

from apps.organizations.enums import OrganizationKind, WorkspaceApp

if TYPE_CHECKING:
    from apps.projects.models import Project

    from apps.organizations.models import Organization

__all__ = ['Workspace']


class Workspace:
    """A workspace as the rest of the backend sees it: what it is, the
    app it is used in, and every address into it and its projects.

    A workspace lives in exactly one app, by its kind: a team's in the
    team app, every other kind's in the main app. Links into a workspace
    are built here and nowhere else, so none can point at the wrong app.
    """

    def __init__(self, organization: Organization) -> None:
        self.organization = organization

    @classmethod
    def for_id(cls, organization_id: Any) -> Workspace | None:
        """The workspace with this id, or None. Anything that is not an
        id reads as none, without a query."""
        from apps.organizations.models import Organization

        try:
            uuid.UUID(str(organization_id))
        except ValueError:
            return None
        organization = Organization.objects.only('id', 'name', 'kind').filter(pk=organization_id).first()
        return cls(organization) if organization is not None else None

    @classmethod
    def known(cls, organization_id: Any, kind: OrganizationKind) -> Workspace:
        """A workspace whose kind the caller already knows, without a read:
        a job's is a hiring workspace, since jobs live nowhere else."""
        from apps.organizations.models import Organization

        return cls(Organization(pk=organization_id, kind=kind))

    @classmethod
    def for_project(cls, project: Project | None) -> Workspace | None:
        organization = getattr(project, 'organization', None) if project is not None else None
        return cls(organization) if organization is not None else None

    @classmethod
    def main_app_url(cls) -> str:
        """The main app, where every account-level page lives. On an
        instance without it, the team app holds them instead."""
        if not Instance.is_app_enabled(InstanceApp.USER):
            return cls.team_app_url()
        return (getattr(settings, 'FRONTEND_URL', '') or '').rstrip('/')

    @staticmethod
    def team_app_url() -> str:
        return InstanceValues.address('TEAM_APP_URL')

    # ── what it is ────────────────────────────────────────────────

    @property
    def id(self) -> str:
        return str(self.organization.pk)

    @property
    def name(self) -> str:
        return self.organization.name

    @property
    def kind(self) -> OrganizationKind:
        return OrganizationKind(self.organization.kind)

    @property
    def app(self) -> WorkspaceApp:
        return self.kind.app

    @property
    def is_team(self) -> bool:
        return self.app is WorkspaceApp.TEAM

    # ── where it is ───────────────────────────────────────────────

    @property
    def app_url(self) -> str:
        """The app it is used in. A team app with no URL configured falls
        back to the main app rather than building a relative link."""
        if self.is_team:
            return self.team_app_url() or self.main_app_url()
        return self.main_app_url()

    def absolute(self, path: str) -> str:
        """A path the caller already built (it may carry a query) on its
        app: where a payment provider sends someone back to."""
        return f"{self.app_url}/{path.lstrip('/')}"

    def url(self, *segments: Any) -> str:
        """`/[workspace]/…` on its app; its home with no segments."""
        return join_url(self.app_url, self.id, *segments)

    def project_url(self, project: Project, *segments: Any, trailing_slash: bool = False) -> str:
        """`/[workspace]/projects/[project]/…` on its app."""
        return join_url(self.app_url, self.id, 'projects', project.id, *segments, trailing_slash=trailing_slash)

    def billing_url(self, page: str = '') -> str:
        """Its billing: the index, which opens on the side its billing
        mode uses, or one `page` ("plans", "subscription")."""
        return self.url('org', 'settings', 'billing', page)

    def jobs_url(self, *segments: Any) -> str:
        """Its Jobs section, or a page under it."""
        return self.url('org', 'jobs', *segments)

    def team_projects_url(self) -> str:
        return self.url('org', 'team-projects')

    def enrollment_invite_url(self, token: str) -> str:
        """Where an invite to work here is accepted, whether or not it
        names one of its projects."""
        return join_url(self.app_url, 'enrollments', 'invite', token)

    def manager_invite_url(self, token: str) -> str:
        return join_url(self.app_url, 'managers', 'invite', token)
