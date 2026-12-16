"""`AgentComments` — something an agent says on a subject's thread of its own accord, not as a reply."""

from __future__ import annotations

from uuid import UUID

from django.db import transaction
from django.db.models import Model

from apps.comments.models import Comment
from apps.comments.realtime import broadcast_comment_created
from apps.comments.subjects import CommentSubject, subjects

__all__ = ['AgentComments']


class AgentComments:
    """Posted and announced together, so an open thread shows the comment without a reload. Announced once the
    comment is committed, so nobody is told about one that was rolled back."""

    @classmethod
    def post(cls, subject_slug: str, subject_id: UUID, *, agent_slug: str, body: str) -> Comment:
        """`UnknownSubjectType` or `SubjectNotFound` when there is nothing to post on."""
        return cls.add(
            subjects.resolve(subject_slug, subject_id), subject_type_id=subjects.content_type(subject_slug).pk,
            subject_id=subject_id, agent_slug=agent_slug, body=body,
        )

    @staticmethod
    def add(subject: CommentSubject, *, subject_type_id: int, subject_id: UUID, agent_slug: str, body: str) -> Comment:
        """The same, for a caller that has already resolved the subject, such as a reply to a comment on it."""
        comment = Comment.objects.create(
            subject_type_id=subject_type_id, subject_id=subject_id, author_agent_slug=agent_slug, body=body,
        )
        transaction.on_commit(lambda: broadcast_comment_created(subject=subject, comment=comment))
        return comment

    @classmethod
    def post_on(cls, instance: Model, *, agent_slug: str, body: str) -> Comment:
        """The same, on the subject `instance` is, such as a task."""
        return cls.post(subjects.slug_for_model(type(instance)), instance.pk, agent_slug=agent_slug, body=body)
