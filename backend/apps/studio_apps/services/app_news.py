"""`AppNews` — telling the open studios of the projects an app is on for that it changed."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.models import Project
from apps.realtime_v2.bus import RealtimeBus
from apps.studio_apps.models import AppInstallation, AppInstallationProject, ProjectSelection

__all__ = ['AppNews']


class AppNews:
    """Sent on each project's channel, which every member of the project listens on, as an app's tab shows to all of
    them."""

    APPS_CHANGED: ClassVar[str] = 'apps_changed'
    SCREENS_CHANGED: ClassVar[str] = 'screens_changed'

    def apps_changed(self, installation: AppInstallation) -> None:
        """Whether it runs changed, as when a dev install's CLI comes or goes: its projects' app lists read again."""
        self._send(installation, self.APPS_CHANGED)

    def screens_changed(self, installation: AppInstallation) -> None:
        """Its screen files changed, as when a developer saves: its open tabs reload."""
        self._send(installation, self.SCREENS_CHANGED)

    def _send(self, installation: AppInstallation, action: str) -> None:
        for project_id in self._projects(installation):
            RealtimeBus.app.publish(project_id, action, app=installation.app.key)

    @staticmethod
    def _projects(installation: AppInstallation) -> list:
        if installation.project_selection == ProjectSelection.ALL:
            return list(
                Project.objects.filter(organization_id=installation.organization_id).values_list('pk', flat=True)
            )
        return list(
            AppInstallationProject.objects.filter(installation=installation).values_list('project_id', flat=True)
        )
