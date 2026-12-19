"""`ToolCaller`: who may call an app's tool."""

from django.db import models

__all__ = ['ToolCaller']


class ToolCaller(models.TextChoices):
    AGENT = 'agent', 'The agent'
    SCREEN = 'screen', "The app's own screens"
