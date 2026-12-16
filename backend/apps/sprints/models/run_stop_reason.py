"""`RunStopReason` — why a run was ended other than by its own work, for the chat to say so in its own way."""

from __future__ import annotations

from django.db import models

__all__ = ['RunStopReason']


class RunStopReason(models.TextChoices):
    #: Its sandbox went silent mid-session, and a fresh one was started in its place.
    UNRESPONSIVE = 'unresponsive', 'The sandbox stopped responding'
    #: It was ending when its worker stopped being heard from, and was ended for it.
    WORKER_LOST = 'worker_lost', 'The worker was lost while it ended'
