"""`DeploySetup` — how a project deploys to its workspace's infrastructures: the defaults every one of its environments
deploys with. Where each kind goes, and what it does differently there, are its `targets`."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['DeploySetup']

DEFAULT_COMPOSE_FILE = 'compose.yml'


class DeploySetup(BaseModel):
    project = models.OneToOneField('projects.Project', on_delete=models.CASCADE, related_name='deploy_setup')
    compose_file = models.CharField(max_length=255, default=DEFAULT_COMPOSE_FILE)
    #: The Compose services that receive web traffic, each with the port it listens on in its container:
    #: `[{'service': 'web', 'port': 3000}, {'service': 'api', 'port': 8000}]`. The first is served at the environment's
    #: own address, each other at that address with its name added.
    web_services = models.JSONField(default=list, blank=True)
