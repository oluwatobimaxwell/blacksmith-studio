"""`ArtifactSuggestion` — a change to an artifact suggested in a comment thread, waiting to be accepted or rejected."""

from __future__ import annotations

from django.db import models

from utils.models import ActorOwnedModel, BaseModel

from apps.projects.models.enums.artifact_suggestion_status import ArtifactSuggestionStatus

__all__ = ['ArtifactSuggestion']


class ArtifactSuggestion(BaseModel, ActorOwnedModel):
    ACTOR_PREFIX = 'made_by'
    ACTOR_USER_RELATED_NAME = 'artifact_suggestions'

    thread = models.ForeignKey('projects.ArtifactThread', on_delete=models.CASCADE, related_name='suggestions')
    #: The change, in the artifact type's own terms (a doc: in a block, the text to find and what replaces it).
    change = models.JSONField(default=dict)
    status = models.CharField(
        max_length=16, choices=ArtifactSuggestionStatus.choices, default=ArtifactSuggestionStatus.PENDING
    )
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return f'suggestion in {self.thread_id} ({self.status})'
