"""`DataArea` — a part of a workspace's data an app may be given."""

from django.db import models

__all__ = ['DataArea']


class DataArea(models.TextChoices):
    TICKETS = 'tickets', 'Tickets'
    ARTIFACTS = 'artifacts', 'Artifacts'
    CODE = 'code', 'Code'
    ENVIRONMENTS = 'environments', 'Environments'
    MEMBERS = 'members', 'Members'
    #: Email from the app to any address, with Studio's own mail (`email:send`).
    EMAIL = 'email', 'Email'
