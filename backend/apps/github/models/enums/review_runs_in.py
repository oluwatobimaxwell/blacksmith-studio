"""`ReviewRunsIn` — where the code reviewer reads a pull request, as `CODE_REVIEW_RUNS_IN` says."""

from django.db import models

__all__ = ['ReviewRunsIn']


class ReviewRunsIn(models.TextChoices):
    #: A turn in the ticket's own chat, in the sandbox the work was done in.
    CHAT = 'chat', 'In the ticket’s chat'
    #: The codebase worker, with a checkout or a container of its own.
    WORKER = 'worker', 'On the codebase worker'
