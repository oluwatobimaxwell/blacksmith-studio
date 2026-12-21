"""`DevConnection` — a dev install the CLI just connected, and what the CLI is told."""

from __future__ import annotations

from dataclasses import dataclass

from apps.organizations.workspace.workspace import Workspace
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.services.app_hosting import AppHosting

__all__ = ['DevConnection']


@dataclass(frozen=True)
class DevConnection:
    installation: AppInstallation
    #: What its local backend shows Studio, as a hosted one does (`STUDIO_APP_TOKEN`).
    token: str
    #: The connection this one took over from, to close; '' when there was none.
    replaced: str

    @property
    def screens_url(self) -> str:
        """Where its screens are served, which the CLI's dev server is based at, and reached by for its updates."""
        return AppHosting.screen_url(self.installation.version, '')

    @property
    def page_url(self) -> str:
        """The app's page in the team app, which the CLI prints."""
        installation = self.installation
        return f'{Workspace.team_app_url()}/{installation.organization_id}/apps/{installation.app.key}'
