"""`AppEmailState` — how far one email an app sent has gone."""

from django.db import models

__all__ = ['AppEmailState']


class AppEmailState(models.TextChoices):
    #: Waiting for the mail worker.
    QUEUED = 'queued', 'Queued'
    SENT = 'sent', 'Sent'
    #: The mail server would not take it.
    FAILED = 'failed', 'Failed'
    #: Not sent: the address asked this workspace for no more app email.
    SUPPRESSED = 'suppressed', 'Unsubscribed'
