"""`ScaffoldState` — how a first commit is going.

Its own module because two models carry it now, and the abstract base
that gives them the column cannot import the one that happened to
declare it first.
"""

from __future__ import annotations

from django.db import models

__all__ = ['ScaffoldState']


class ScaffoldState(models.TextChoices):
    """How the first commit is going.

    A road map cannot open its first sprint against an empty
    repository — the planner would read nothing and write tickets for
    a codebase that does not exist yet — so the advancer waits on
    this.
    """

    #: No repository yet: creation was refused and they are being
    #: asked to make one themselves.
    AWAITING_REPO = 'awaiting-repo', 'Awaiting a repository'
    PENDING = 'pending', 'Writing the scaffold'
    READY = 'ready', 'Scaffold pushed'
    FAILED = 'failed', 'Scaffold failed'
