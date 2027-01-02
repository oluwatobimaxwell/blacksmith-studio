"""`StageQueueDrop` — why a ticket stopped waiting for a stage without being let in."""

from django.db import models

__all__ = ['StageQueueDrop']


class StageQueueDrop(models.TextChoices):
    #: The ticket moved some other way, was cancelled, or left the stage it asked from.
    MOVED = 'moved', 'Moved some other way'
    #: A move into another stage was asked for instead.
    REPLACED = 'replaced', 'Another move was asked for'
    #: The person cancelled the wait.
    CANCELLED = 'cancelled', 'Cancelled'
    #: When its turn came, a rule other than room refused it.
    REFUSED = 'refused', 'Refused when its turn came'
