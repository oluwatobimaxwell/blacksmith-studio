"""`TaskRunKind` — what a run on a ticket is.

A turn is the teammate's Claude Code session answering the developer's
messages in the ticket's chat. Opening the pull request and writing the
test cases are runs of their own, each asked for with a button in the studio.
"""

from django.db import models

__all__ = ['TaskRunKind']


class TaskRunKind(models.TextChoices):
    TURN = 'turn', 'Turn'
    PULL_REQUEST = 'pull_request', 'Pull request'
    #: The QA engineer writing the ticket's test cases, for the developer to run.
    QA = 'qa', 'QA'
