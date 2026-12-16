from __future__ import annotations

from django.db import models

__all__ = ['PreviewState']


class PreviewState(models.TextChoices):
    #: Nothing has been deployed yet.
    IDLE = 'idle', 'Idle'
    #: A release is building or starting, and nothing is live.
    DEPLOYING = 'deploying', 'Deploying'
    LIVE = 'live', 'Live'
    #: Stopped for being idle. A visit or a deploy wakes it.
    SLEEPING = 'sleeping', 'Sleeping'
    #: The last release failed and nothing earlier is serving.
    FAILED = 'failed', 'Failed'
