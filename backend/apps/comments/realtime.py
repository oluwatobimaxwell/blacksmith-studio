from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from apps.realtime_v2 import RealtimeBus

from apps.comments.events import (
    CommentAgentTypingStarted,
    CommentAgentTypingStopped,
    CommentCreated,
)

if TYPE_CHECKING:
    from apps.comments.models import Comment
    from apps.comments.subjects import CommentSubject


logger = logging.getLogger('apps.comments.realtime')


def broadcast_comment_created(
    *, subject: 'CommentSubject', comment: 'Comment',
) -> None:
    _broadcast(subject=subject, build=lambda project_id: CommentCreated(
        project_id=project_id,
        subject_type=_subject_slug(comment),
        subject_type_id=int(comment.subject_type_id),
        subject_id=str(comment.subject_id),
        comment_id=str(comment.id),
        author_user_id=(
            str(comment.author_user_id) if comment.author_user_id else None
        ),
        author_agent_slug=comment.author_agent_slug or None,
        occurred_at=(
            comment.updated_at.isoformat() if comment.updated_at else None
        ),
    ))


def broadcast_agent_typing_started(
    *,
    subject: 'CommentSubject',
    triggering: 'Comment',
    agent_slug: str,
) -> None:
    _broadcast(
        subject=subject,
        build=lambda project_id: CommentAgentTypingStarted(
            project_id=project_id,
            subject_type=_subject_slug(triggering),
            subject_type_id=int(triggering.subject_type_id),
            subject_id=str(triggering.subject_id),
            triggering_comment_id=str(triggering.id),
            agent=_agent_actor(agent_slug),
        ),
    )


def broadcast_agent_typing_stopped(
    *,
    subject: 'CommentSubject',
    triggering: 'Comment',
    agent_slug: str,
    reason: str,
) -> None:
    _broadcast(
        subject=subject,
        build=lambda project_id: CommentAgentTypingStopped(
            project_id=project_id,
            subject_type=_subject_slug(triggering),
            subject_type_id=int(triggering.subject_type_id),
            subject_id=str(triggering.subject_id),
            triggering_comment_id=str(triggering.id),
            agent=_agent_actor(agent_slug),
            reason=reason,
        ),
    )


def _broadcast(*, subject: 'CommentSubject', build) -> None:
    """Send a comment event to the project that owns this subject."""
    project = subject.project()
    if project is None or project.id is None:
        return
    event = build(str(project.id))
    RealtimeBus.comment.publish(project.id, event.type.removeprefix('comment.'), **event.payload())


def _subject_slug(comment: 'Comment') -> str | None:
    from apps.comments.subjects import subjects
    model_cls = comment.subject_type.model_class()
    if model_cls is None:
        return None
    return subjects.slug_for_model(model_cls)


def _agent_actor(slug: str) -> dict[str, Any]:
    try:
        from apps.ai.agent_registry import agent_registry
    except Exception:
        return {'slug': slug, 'name': slug, 'avatar_url': '', 'kind': 'agent'}
    agent_cls = agent_registry.find(slug)
    persona = getattr(agent_cls, 'persona', None) if agent_cls else None
    return {
        'slug': slug,
        'name': getattr(persona, 'name', '') or slug,
        'avatar_url': getattr(persona, 'image_url', '') or '',
        'kind': 'agent',
    }
