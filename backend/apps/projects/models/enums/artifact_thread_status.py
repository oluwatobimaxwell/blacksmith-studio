"""`ArtifactThreadStatus` — whether a comment thread on an artifact is still open."""

from django.db import models

__all__ = ['ArtifactThreadStatus']


class ArtifactThreadStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    RESOLVED = 'resolved', 'Resolved'
