"""`ArtifactThread` — a comment thread on part of an artifact: where it points, and whether it is still open. Its
comments are `apps.comments.Comment`s on it; the changes suggested in it are `ArtifactSuggestion`s."""

from __future__ import annotations

from django.contrib.contenttypes.fields import GenericRelation
from django.db import models

from utils.models import ActorOwnedModel, BaseModel

from apps.projects.models.enums.artifact_thread_status import ArtifactThreadStatus

__all__ = ['ArtifactThread']


class ArtifactThread(BaseModel, ActorOwnedModel):
    ACTOR_PREFIX = 'created_by'
    ACTOR_USER_RELATED_NAME = 'artifact_threads'

    document = models.ForeignKey('projects.ProjectDocument', on_delete=models.CASCADE, related_name='threads')
    #: Where on the artifact it points, in its type's own terms (a doc: a block and the text quoted in it).
    anchor = models.JSONField(default=dict, blank=True)
    #: The words commented on, as they were, to show and to tell the agent.
    quote = models.TextField(blank=True, default='')
    status = models.CharField(max_length=16, choices=ArtifactThreadStatus.choices, default=ArtifactThreadStatus.OPEN)
    #: Opened for the agent, who answers in it; until it does, the thread says it is working on it.
    asks_agent = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)
    comments = GenericRelation('comments.Comment', content_type_field='subject_type', object_id_field='subject_id')

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['document', 'status'])]

    @property
    def awaiting_agent(self) -> bool:
        """Asked the agent, and nothing from it since the latest person's comment: it is working on it."""
        if not self.asks_agent or self.status != ArtifactThreadStatus.OPEN:
            return False
        comments = list(self.comments.all())
        asked = max((c.created_at for c in comments if not c.author_agent_slug), default=None)
        if asked is None:
            return False
        answered = [c.created_at for c in comments if c.author_agent_slug]
        answered += [s.created_at for s in self.suggestions.all() if s.made_by_agent_slug]
        return not any(at >= asked for at in answered)

    def __str__(self) -> str:
        return f'thread on {self.document_id} ({self.status})'
