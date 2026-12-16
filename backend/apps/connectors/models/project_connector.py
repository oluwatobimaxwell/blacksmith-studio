"""`ProjectConnector` — whether a project uses one of its workspace's connectors."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['ProjectConnector']


class ProjectConnector(BaseModel):
    """A project uses none of its workspace's connectors until someone who can manage it turns one on."""

    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='connector_links')
    connector = models.ForeignKey('connectors.Connector', on_delete=models.CASCADE, related_name='project_links')
    is_enabled = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['project', 'connector'], name='one_link_per_project_connector')]
