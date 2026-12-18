"""`DataAccess` — how far an app may go in a data area: `change` includes `read`."""

from django.db import models

__all__ = ['DataAccess']


class DataAccess(models.TextChoices):
    READ = 'read', 'Read'
    CHANGE = 'change', 'Read and change'
