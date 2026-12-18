"""`AppInstallationQuerySet` — which installations are which."""

from __future__ import annotations

from django.db import models
from django.db.models import Exists, OuterRef, Prefetch, Q

from apps.studio_apps.models.app_installation_project import AppInstallationProject
from apps.studio_apps.models.app_version import AppVersion
from apps.studio_apps.models.enums.installation_status import InstallationStatus
from apps.studio_apps.models.enums.project_selection import ProjectSelection

__all__ = ['AppInstallationQuerySet']


class AppInstallationQuerySet(models.QuerySet):
    def for_display(self) -> AppInstallationQuerySet:
        """With what `AppInstallationSerializer` reads, each version only as far as its line in the history."""
        history = AppVersion.objects.only('id', 'app_id', 'version', 'created_at', 'uploaded_by').select_related(
            'uploaded_by'
        )
        return self.select_related('app', 'organization', 'version__app', 'added_by').prefetch_related(
            'project_links', Prefetch('app__versions', queryset=history)
        )

    def on_for(self, project) -> AppInstallationQuerySet:
        """The outside apps running for a project: active in its workspace, and on for every project or for this one."""
        chosen = AppInstallationProject.objects.filter(installation=OuterRef('pk'), project=project)
        return self.filter(
            Q(project_selection=ProjectSelection.ALL) | Exists(chosen),
            organization_id=project.organization_id,
            status=InstallationStatus.ACTIVE,
            app__is_built_in=False,
        )
