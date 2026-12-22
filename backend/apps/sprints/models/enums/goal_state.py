"""`GoalState` — where a Flow goal stands."""

from django.db import models

__all__ = ['GoalState']


class GoalState(models.TextChoices):
    OPEN = 'open', 'Open'
    SHIPPED = 'shipped', 'Shipped'
    DROPPED = 'dropped', 'Dropped'
