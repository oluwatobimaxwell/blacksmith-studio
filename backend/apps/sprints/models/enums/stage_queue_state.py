"""`StageQueueState` — where a ticket stands in the queue of the stage it waits to enter."""

from django.db import models

__all__ = ['StageQueueState']


class StageQueueState(models.TextChoices):
    WAITING = 'waiting', 'Waiting for room'
    ADMITTED = 'admitted', 'Let in'
    DROPPED = 'dropped', 'No longer waiting'
