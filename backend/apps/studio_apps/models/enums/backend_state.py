"""`BackendState` — where an installation's hosted backend has got to."""

from django.db import models

__all__ = ['BackendState']


class BackendState(models.TextChoices):
    #: Asked for, and its container on the way.
    STARTING = 'starting', 'Starting'
    RUNNING = 'running', 'Running'
    #: Its container could not be started, or stopped on its own; the reconciler starts it again.
    FAILED = 'failed', 'Failed'
    #: Taken down because its app was suspended or removed.
    STOPPED = 'stopped', 'Stopped'
