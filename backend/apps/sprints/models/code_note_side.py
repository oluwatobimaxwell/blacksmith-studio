from django.db import models

__all__ = ['CodeNoteSide']


class CodeNoteSide(models.TextChoices):
    """Which side of the diff the lines are on: the change as it is now, or the lines it took out."""

    NEW = 'new', 'New'
    OLD = 'old', 'Old'
