"""`Infrastructure` — where a project's environments deploy: one or more of a workspace's linked servers, its nodes.
Shared by the workspace's projects, or one project's own."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.machines.runner_reason import RunnerReason

__all__ = ['Infrastructure']


class Infrastructure(BaseModel):
    """One node deploys with Docker Compose, as a single server always has. Its nodes follow whose it is."""

    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE, related_name='infrastructures')
    #: The project it is attached to: only that project deploys to it. None for one the whole workspace shares. A
    #: project's deletion leaves it to the workspace.
    project = models.ForeignKey('projects.Project', on_delete=models.SET_NULL, null=True, blank=True, related_name='own_infrastructures')
    name = models.CharField(max_length=80)
    #: The node its deploys run on, which the router its addresses point at, its registry and what is pinned to it
    #: share. Its first manager until it is handed over.
    main = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: The manager becoming its main while what is pinned to the main is copied over.
    handing_to = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: Whether the main is removed once it is handed over.
    removes_main = models.BooleanField(default=False)
    #: Why the last handover did not happen, in a sentence.
    handover_error = models.CharField(max_length=RunnerReason.LENGTH, blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return self.name
