"""`DeliveryMode` — how a project's work moves: in dated sprints, or through Flow's stages."""

from django.conf import settings
from django.db import models

__all__ = ['DeliveryMode']


class DeliveryMode(models.TextChoices):
    SPRINT = 'sprint', 'Sprints'
    FLOW = 'flow', 'Flow'

    @classmethod
    def default(cls) -> str:
        """The mode a new project starts in: the instance's `PROJECT_DELIVERY_MODE`."""
        return settings.PROJECT_DELIVERY_MODE
