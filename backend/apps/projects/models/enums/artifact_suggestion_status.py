"""`ArtifactSuggestionStatus` — what became of a change suggested in a comment thread."""

from django.db import models

__all__ = ['ArtifactSuggestionStatus']


class ArtifactSuggestionStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    ACCEPTED = 'accepted', 'Accepted'
    REJECTED = 'rejected', 'Rejected'
