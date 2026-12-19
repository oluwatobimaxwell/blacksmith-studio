"""`BuiltInInstallations` — every built-in app installed in a team workspace."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.organizations.workspace import Workspace
from apps.studio_apps.models import App, AppInstallation, BuiltInApp

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BuiltInInstallations']


class BuiltInInstallations:
    """Only a team workspace has the studio, so only a team workspace has apps."""

    def install(self, organization: Organization) -> None:
        """Installs whichever built-ins it does not have yet; running it again changes nothing."""
        if not Workspace(organization).is_team:
            return
        keys = BuiltInApp.values
        App.objects.bulk_create(
            [App(key=key, is_built_in=True, origin_label=App.label_for(key)) for key in keys], ignore_conflicts=True
        )
        AppInstallation.objects.bulk_create(
            [AppInstallation(organization=organization, app=app) for app in App.objects.filter(key__in=keys)],
            ignore_conflicts=True,
        )
