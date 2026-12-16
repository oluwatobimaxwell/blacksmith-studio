"""`Deployment` — one deploy of a project's code to a linked server, run there by its runner."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.deployments.enums import DeploymentState, DeployTrigger

__all__ = ['Deployment']


class Deployment(BaseModel):
    machine = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, related_name='deployments')
    environment = models.ForeignKey(
        'deployments.Environment', on_delete=models.CASCADE, null=True, blank=True, related_name='deployments',
    )
    trigger = models.CharField(max_length=16, choices=DeployTrigger.choices, default=DeployTrigger.BUTTON)
    started_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: The branch it deployed.
    branch = models.CharField(max_length=255, blank=True, default='')
    commit_message = models.CharField(max_length=500, blank=True, default='')
    #: Of the variables it deployed with: a later change shows the environment needs deploying again.
    variables_digest = models.CharField(max_length=64, blank=True, default='')
    #: The Compose project it runs as on the server: its containers are grouped under it.
    name = models.CharField(max_length=63)
    commit_sha = models.CharField(max_length=40, blank=True, default='')
    compose_file = models.CharField(max_length=255)
    #: Where its web services are served, the first the environment's own address:
    #: `[{'service': 'web', 'host': 'shop-3f9a.box-1a2b.example.dev'}, …]`.
    addresses = models.JSONField(default=list, blank=True)
    state = models.CharField(max_length=16, choices=DeploymentState.choices, default=DeploymentState.RUNNING)
    #: What the runner printed, secrets masked.
    log = models.TextField(blank=True, default='')
    #: Why it failed, or who stopped it, in a sentence.
    error = models.TextField(blank=True, default='')
    finished_at = models.DateTimeField(null=True, blank=True)
    #: Whether its volumes start as a copy of staging's, before it starts.
    copies_staging_data = models.BooleanField(default=False)
    #: Where a running deploy has got to, as its runner said: `download`, `build` (of `stage_service`), `copy` or
    #: `start`.
    #: Empty before the runner says, and from runners too old to say.
    stage = models.CharField(max_length=16, blank=True, default='')
    stage_service = models.CharField(max_length=63, blank=True, default='')
    #: What the runner was sent, sealed, while it runs: sent again if the connection drops before it arrives.
    sealed_instructions = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']

    @property
    def site_url(self) -> str:
        """Where it serves on the web: its first address; '' before it has one."""
        return f"https://{self.addresses[0]['host']}" if self.addresses else ''
