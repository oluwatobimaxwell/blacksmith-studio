from __future__ import annotations

from django.db import models

__all__ = ['EnvironmentPage']


class EnvironmentPage(models.TextChoices):
    """An environment's own pages in Infrastructures, by their part of its address."""

    OVERVIEW = 'overview', 'Overview'
    DEPLOYMENTS = 'deployments', 'Deployments'
    VARIABLES = 'variables', 'Variables'
    SETTINGS = 'settings', 'Settings'
    SERVERS = 'servers', 'Servers'
