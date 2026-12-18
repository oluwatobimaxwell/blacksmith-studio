"""`AppInstallationQuerySet` — which installations are which."""

from __future__ import annotations

from django.db import models
from django.db.models import Q

from apps.studio_apps.models.enums.installation_status import InstallationStatus
from apps.studio_apps.models.enums.project_selection import ProjectSelection

__all__ = ['AppInstallationQuerySet']


class AppInstallationQuerySet(models.QuerySet):
    def on_for(self, project) -> AppInstallationQuerySet:
        """The outside apps running for a project: active in its workspace, and on for every project or for this one."""
        return (
            self.filter(
                organization_id=project.organization_id, status=InstallationStatus.ACTIVE, app__is_built_in=False
            )
            .filter(Q(project_selection=ProjectSelection.ALL) | Q(project_links__project=project))
            .distinct()
        )
