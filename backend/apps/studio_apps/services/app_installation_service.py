"""`AppInstallationService` — what someone who can manage a workspace's apps changes about an installed one."""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any
from uuid import UUID

from django.db import transaction
from django.utils import timezone

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppInstallation, AppInstallationProject, InstallationStatus, ProjectSelection
from apps.studio_apps.services.app_backend_runner import AppBackendRunner
from apps.studio_apps.services.app_lifecycle import AppLifecycle

__all__ = ['AppInstallationService']


class AppInstallationService:
    """A built-in app is always on, for every project, and is never changed here."""

    def choose_projects(
        self, installation: AppInstallation, selection: str, project_ids: Iterable[UUID] = (), *, by: Any
    ) -> None:
        """On for every project, those made later included, or only for the projects given, which must be the
        workspace's own; its backend is told, and its audit log names `by`, the admin."""
        with transaction.atomic():
            self.set_projects(installation, selection, project_ids)
            AppLifecycle().projects_changed(installation, by)

    def set_projects(self, installation: AppInstallation, selection: str, project_ids: Iterable[UUID] = ()) -> None:
        """As `choose_projects`, telling no one: for installing, which tells its backend itself."""
        self._check_changeable(installation)
        projects = self._chosen(installation, project_ids) if selection == ProjectSelection.SELECTED else []
        with transaction.atomic():
            installation.project_selection = selection
            installation.save(update_fields=['project_selection', 'updated_at'])
            installation.project_links.all().delete()
            AppInstallationProject.objects.bulk_create(
                [AppInstallationProject(installation=installation, project=project) for project in projects]
            )

    def set_status(self, installation: AppInstallation, status: str, *, by: Any) -> None:
        """Suspends it, resumes it, or removes it at once; a removed installation stays for 30 days, so installing the
        app again brings its data back."""
        self._check_changeable(installation)
        changed = installation.status != status
        installation.status = status
        if status == InstallationStatus.REMOVED:
            installation.removed_at = timezone.now()
        with transaction.atomic():
            installation.save(update_fields=['status', 'removed_at', 'updated_at'])
            if changed:
                AppLifecycle().status_changed(installation, by)
        AppBackendRunner.schedule(installation)

    @staticmethod
    def _chosen(installation: AppInstallation, project_ids: Iterable[UUID]) -> list:
        ids = set(project_ids)
        if not ids:
            raise AppRefused('Choose at least one project, or put the app on for all of them.')
        projects = list(installation.organization.projects.filter(pk__in=ids))
        if len(projects) != len(ids):
            raise AppRefused("Only this workspace's projects can be chosen.")
        return projects

    @staticmethod
    def _check_changeable(installation: AppInstallation) -> None:
        if installation.app.is_built_in:
            raise AppRefused('Built-in apps are always on, for every project.')
        if installation.status == InstallationStatus.REMOVED:
            raise AppRefused('This app has been removed. Install it again to change it.')
