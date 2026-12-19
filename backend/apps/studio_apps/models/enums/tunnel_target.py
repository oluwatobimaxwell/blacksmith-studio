"""`TunnelTarget` — which side of a dev install's CLI answers a request sent down its tunnel."""

from django.db import models

__all__ = ['TunnelTarget']


class TunnelTarget(models.TextChoices):
    #: The app's backend, running on the developer's machine.
    SERVER = 'server', 'Server'
    #: A file under the app's `ui/`, which the CLI serves.
    SCREEN = 'screen', 'Screen'
