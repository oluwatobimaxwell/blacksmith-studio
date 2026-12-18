"""`AppInstallation` — one app installed in one workspace."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.studio_apps.models.app_installation_queryset import AppInstallationQuerySet
from apps.studio_apps.models.enums.installation_status import InstallationStatus
from apps.studio_apps.models.enums.project_selection import ProjectSelection

__all__ = ['AppInstallation']


class AppInstallation(BaseModel):
    """Made by someone who can manage the workspace's apps, or by Studio for a built-in. A removed one is kept for
    30 days, so installing the app again brings its data back."""

    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='app_installations'
    )
    app = models.ForeignKey('studio_apps.App', on_delete=models.CASCADE, related_name='installations')
    #: The version it runs, for an outside app; a built-in runs with Studio.
    version = models.ForeignKey(
        'studio_apps.AppVersion', null=True, blank=True, on_delete=models.PROTECT, related_name='installations'
    )
    status = models.CharField(max_length=16, choices=InstallationStatus.choices, default=InstallationStatus.ACTIVE)
    project_selection = models.CharField(max_length=16, choices=ProjectSelection.choices, default=ProjectSelection.ALL)
    removed_at = models.DateTimeField(null=True, blank=True)
    #: The scopes the workspace approved (`tickets:read`): the manifest's required ones and the optional ones chosen.
    #: An app reads this, never its manifest. Empty for a built-in, which runs with Studio.
    granted = models.JSONField(default=list, blank=True)
    #: Who added it to the workspace; none for a built-in.
    added_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+'
    )

    objects = AppInstallationQuerySet.as_manager()

    class Meta:
        ordering = ['app__key']
        constraints = [models.UniqueConstraint(fields=['organization', 'app'], name='one_installation_per_app')]

    def __str__(self) -> str:
        return f'{self.app_id} in {self.organization_id}'
