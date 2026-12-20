"""`AppInstallationQuerySet` — which installations are which."""

from __future__ import annotations

from datetime import timedelta
from typing import ClassVar

from django.db import models
from django.db.models import Exists, OuterRef, Prefetch, Q
from django.utils import timezone

from apps.studio_apps.models.app_installation_project import AppInstallationProject
from apps.studio_apps.models.app_version import AppVersion
from apps.studio_apps.models.enums.installation_status import InstallationStatus
from apps.studio_apps.models.enums.project_selection import ProjectSelection

__all__ = ['AppInstallationQuerySet']


class AppInstallationQuerySet(models.QuerySet):
    #: How long a removed installation's data is kept, so installing the app again brings it back.
    KEPT: ClassVar[timedelta] = timedelta(days=30)

    def past_keeping(self) -> AppInstallationQuerySet:
        """Removed longer ago than their data is kept."""
        return self.filter(status=InstallationStatus.REMOVED, removed_at__lt=timezone.now() - self.KEPT)

    def lock(self, installation) -> None:
        """Holds the installation's row until the transaction ends: one writer at a time to what it keeps, so two
        writes cannot both fit in the room left for one."""
        list(self.select_for_update().filter(pk=installation.pk).values_list('pk', flat=True))

    def for_display(self) -> AppInstallationQuerySet:
        """With what `AppInstallationSerializer` reads, each version only as far as its line in the history."""
        history = AppVersion.objects.only('id', 'app_id', 'version', 'created_at', 'uploaded_by').select_related(
            'uploaded_by'
        )
        return self.select_related(
            'app', 'organization', 'version__app__developer', 'version__app__dev_chat', 'added_by'
        ).prefetch_related('project_links', Prefetch('app__versions', queryset=history))

    def sent_events_of(self, area: str) -> AppInstallationQuerySet:
        """Active, on a version whose manifest lists the area in `events`."""
        return self.filter(status=InstallationStatus.ACTIVE, version__manifest__events__contains=[area])

    def on_for(self, project) -> AppInstallationQuerySet:
        """The outside apps running for a project: active in its workspace, and on for every project or for this one."""
        chosen = AppInstallationProject.objects.filter(installation=OuterRef('pk'), project=project)
        return self.filter(
            Q(project_selection=ProjectSelection.ALL) | Exists(chosen),
            organization_id=project.organization_id,
            status=InstallationStatus.ACTIVE,
            app__is_built_in=False,
        )
