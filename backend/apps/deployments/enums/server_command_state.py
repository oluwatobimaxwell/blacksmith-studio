from __future__ import annotations

from django.db import models

__all__ = ['ServerCommandState']


class ServerCommandState(models.TextChoices):
    #: Asked for by a teammate; the person has not allowed or declined it yet.
    WAITING = 'waiting', 'Waiting'
    DECLINED = 'declined', 'Declined'
    #: Not answered in time: never run.
    EXPIRED = 'expired', 'Expired'
    #: Allowed, and sent to the server's runner.
    RUNNING = 'running', 'Running'
    #: It ended with exit code 0.
    SUCCEEDED = 'succeeded', 'Succeeded'
    #: It ended with another exit code, ran out of time, or could not be run.
    FAILED = 'failed', 'Failed'
