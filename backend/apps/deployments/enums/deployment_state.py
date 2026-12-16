from __future__ import annotations

from django.db import models

__all__ = ['DeploymentState']


class DeploymentState(models.TextChoices):
    #: Sent to the server's runner, which is building and starting it.
    RUNNING = 'running', 'Running'
    #: Its containers are up.
    SUCCEEDED = 'succeeded', 'Succeeded'
    FAILED = 'failed', 'Failed'
    #: Ended by someone before it finished; its server was told to stop it.
    STOPPED = 'stopped', 'Stopped'
