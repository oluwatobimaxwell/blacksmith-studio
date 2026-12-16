"""`ArtifactThreads` — comment threads on one artifact: opened on part of it, answered, resolved. Their comments are
`apps.comments.Comment`s, by a person or the agent."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db import transaction
from django.db.models import Prefetch, QuerySet
from django.utils import timezone

from apps.comments.models import Comment

from apps.projects.artifacts.artifact_types import ArtifactTypes
from apps.projects.artifacts.comments.thread_events import ThreadEvents
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.models import ArtifactSuggestion, ArtifactThread, ArtifactThreadStatus

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['ArtifactThreads']


class ArtifactThreads:
    def __init__(self, document: 'ProjectDocument') -> None:
        self._document = document

    def listed(self) -> QuerySet[ArtifactThread]:
        """Its threads, oldest first, with their comments and suggestions."""
        return (
            self._document.threads.select_related('created_by_user')
            .prefetch_related(
                Prefetch(
                    'comments',
                    queryset=Comment.objects.filter(deleted_at__isnull=True).select_related(
                        'author_user', 'subject_type'
                    ),
                ),
                Prefetch('suggestions', queryset=ArtifactSuggestion.objects.select_related('made_by_user')),
            )
            .order_by('created_at')
        )

    def find(self, thread_id: Any) -> ArtifactThread:
        thread = self._document.threads.filter(pk=thread_id).first()
        if thread is None:
            raise ArtifactRefused('That comment is not on this artifact.')
        return thread

    @transaction.atomic
    def open(self, *, anchor: dict[str, Any], quote: str, body: str, asks_agent: bool, user: Any) -> ArtifactThread:
        rules = ArtifactTypes.of(self._document.format).comment_rules()
        thread = ArtifactThread.objects.create(
            document=self._document,
            anchor=rules.anchor(anchor, quote),
            quote=quote,
            asks_agent=asks_agent,
            created_by_user=user,
        )
        self._add(thread, body, announce=True, author_user=user)
        return thread

    def reply(
        self, thread: ArtifactThread, body: str, *, user: Any = None, agent_slug: str = '', announce: bool = True
    ) -> Comment:
        """`announce=False` when the change it comes with already tells open screens."""
        if not body.strip():
            raise ArtifactRefused('Write the reply.')
        return self._add(thread, body, announce=announce, author_user=user, author_agent_slug=agent_slug)

    def resolve(self, thread: ArtifactThread, *, resolved: bool) -> ArtifactThread:
        thread.status = ArtifactThreadStatus.RESOLVED if resolved else ArtifactThreadStatus.OPEN
        thread.resolved_at = timezone.now() if resolved else None
        thread.save(update_fields=['status', 'resolved_at', 'updated_at'])
        ThreadEvents.changed(self._document)
        return thread

    def _add(self, thread: ArtifactThread, body: str, *, announce: bool, **author: Any) -> Comment:
        comment = Comment.objects.create(subject=thread, body=body.strip(), **author)
        if announce:
            ThreadEvents.changed(self._document)
        return comment
