"""`ProjectSelection` — which of its workspace's projects an installed app is on for."""

from django.db import models

__all__ = ['ProjectSelection']


class ProjectSelection(models.TextChoices):
    #: Every project, those made later included.
    ALL = 'all', 'All projects'
    #: Only the projects listed (`AppInstallationProject`).
    SELECTED = 'selected', 'Selected projects'
