"""`AppAuditOutcome`: how what an app's audit log records went."""

from django.db import models

__all__ = ['AppAuditOutcome']


class AppAuditOutcome(models.TextChoices):
    DONE = 'done', 'Done'
    #: Not allowed, or asked for wrongly.
    REFUSED = 'refused', 'Refused'
    #: Allowed, and it went wrong.
    FAILED = 'failed', 'Failed'
