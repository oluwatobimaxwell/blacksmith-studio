"""`InstallationStatus` — whether an installed app is working in its workspace."""

from django.db import models

__all__ = ['InstallationStatus']


class InstallationStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    #: Stopped by an admin, and undoable.
    SUSPENDED = 'suspended', 'Suspended'
    #: Taken out by an admin; its data is kept for 30 days in case it is installed again.
    REMOVED = 'removed', 'Removed'
