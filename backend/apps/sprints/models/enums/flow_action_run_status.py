"""`FlowActionRunStatus` — where one run of a Flow stage action stands."""

from django.db import models

__all__ = ['FlowActionRunStatus']


class FlowActionRunStatus(models.TextChoices):
    QUEUED = 'queued', 'Queued'
    RUNNING = 'running', 'Running'
    DONE = 'done', 'Done'
    FAILED = 'failed', 'Failed'
    #: The action is a placeholder: it ran, and did nothing.
    NOT_BUILT = 'not_built', 'Not built'
