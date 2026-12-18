"""`AppInstallationProject` — a project an installed app is on for, when it is on for selected projects."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['AppInstallationProject']


class AppInstallationProject(BaseModel):
    installation = models.ForeignKey(
        'studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='project_links'
    )
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='app_links')

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['installation', 'project'], name='one_link_per_installation_project')
        ]
