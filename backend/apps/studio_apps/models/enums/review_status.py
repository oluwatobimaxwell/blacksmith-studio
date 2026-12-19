"""`ReviewStatus` — whether Studio has reviewed an app version."""

from __future__ import annotations

from django.db import models

__all__ = ['ReviewStatus']


class ReviewStatus(models.TextChoices):
    #: Uploaded by a workspace into itself; nobody else has looked at it.
    NOT_REVIEWED = 'not_reviewed', 'Not reviewed'
    REVIEWED = 'reviewed', 'Reviewed'
