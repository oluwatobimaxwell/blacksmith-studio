"""`FlowMoment` — when a Flow stage's action runs: as a ticket enters the stage, or as it leaves."""

from django.db import models

__all__ = ['FlowMoment']


class FlowMoment(models.TextChoices):
    ENTERED = 'entered', 'Entered'
    LEFT = 'left', 'Left'
