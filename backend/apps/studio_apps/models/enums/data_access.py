"""`DataAccess` — how far an app may go in a data area: `change` includes `read`; `send` is email's only access."""

from django.db import models

__all__ = ['DataAccess']


class DataAccess(models.TextChoices):
    READ = 'read', 'Read'
    CHANGE = 'change', 'Read and change'
    SEND = 'send', 'Send'
