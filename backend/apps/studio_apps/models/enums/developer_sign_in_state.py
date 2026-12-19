"""`DeveloperSignInState` — where a CLI's sign-in stands."""

from django.db import models

__all__ = ['DeveloperSignInState']


class DeveloperSignInState(models.TextChoices):
    #: Shown a code, waiting for the person to approve it in Studio.
    PENDING = 'pending', 'Waiting'
    APPROVED = 'approved', 'Approved'
    DENIED = 'denied', 'Denied'
    #: The CLI took its key; the sign-in is spent.
    COLLECTED = 'collected', 'Done'
