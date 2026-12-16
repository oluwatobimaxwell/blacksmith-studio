from __future__ import annotations

from django.db import models

__all__ = ['ReleaseTrigger']


class ReleaseTrigger(models.TextChoices):
    MANUAL = 'manual', 'Deployed by hand'
    PUSH = 'push', 'Pushed to the default branch'
