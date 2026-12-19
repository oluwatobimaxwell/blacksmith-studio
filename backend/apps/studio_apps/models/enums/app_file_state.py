"""`AppFileState` — whether an app's file has reached the bucket."""

from django.db import models

__all__ = ['AppFileState']


class AppFileState(models.TextChoices):
    #: A link to put it was given; nothing is known to be there yet.
    GRANTED = 'granted', 'Granted'
    #: Found in the bucket as granted, and counted against the installation's room.
    STORED = 'stored', 'Stored'
