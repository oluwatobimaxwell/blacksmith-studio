from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from django.contrib.contenttypes.models import ContentType

from apps.ai.agent_registry import UnknownAgentError, agent_registry

from apps.comments.agent_comments import AgentComments
from apps.comments.models import Comment
from apps.comments.realtime import (
    broadcast_agent_typing_started,
    broadcast_agent_typing_stopped,
    broadcast_comment_created,
)
from apps.comments.services.reply import AgentReplyRunner
from apps.comments.services.routing import TargetPicker

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent
    from apps.users.models import CustomUser

    from apps.comments.subjects import CommentSubject


logger = logging.getLogger(__name__)

HISTORY_LIMIT = 20


@dataclass(frozen=True)
class PostResult:
    comment: Comment
    agent_reply: Comment | None


class CommentService:
    def __init__(
        self,
        *,
        picker: TargetPicker | None = None,
        runner: AgentReplyRunner | None = None,
    ) -> None:
        self._picker = picker or TargetPicker()
        self._runner = runner or AgentReplyRunner()

    def post_comment(
        self,
        *,
        subject: 'CommentSubject',
        subject_type: ContentType,
        subject_id: UUID,
        author: 'CustomUser',
        body: str,
        target_agent_slug: str | None = None,
    ) -> PostResult:
        user_comment = self._persist_user_comment(
            subject_type=subject_type,
            subject_id=subject_id,
            author=author,
            body=body,
        )
        broadcast_comment_created(subject=subject, comment=user_comment)

        from apps.organizations.services import MemberActivityStamp

        MemberActivityStamp().record(
            user=author,
            project=subject.project(),
            at=user_comment.created_at,
        )

        agent_reply = self._maybe_reply(
            subject=subject,
            triggering=user_comment,
            target_agent_slug=target_agent_slug,
        )
        return PostResult(comment=user_comment, agent_reply=agent_reply)

    @staticmethod
    def _persist_user_comment(
        *,
        subject_type: ContentType,
        subject_id: UUID,
        author: 'CustomUser',
        body: str,
    ) -> Comment:
        return Comment.objects.create(
            subject_type=subject_type,
            subject_id=subject_id,
            author_user=author,
            body=body,
        )

    def _maybe_reply(
        self,
        *,
        subject: 'CommentSubject',
        triggering: Comment,
        target_agent_slug: str | None,
    ) -> Comment | None:
        slug = self._picker.pick(
            subject=subject,
            comment=triggering,
            override=target_agent_slug,
        )
        if not slug:
            return None

        try:
            agent = self._load_agent(slug)
        except UnknownAgentError:
            logger.warning('post_comment: unknown agent slug=%s', slug)
            return None

        broadcast_agent_typing_started(
            subject=subject, triggering=triggering, agent_slug=slug,
        )

        history = self._recent_history(triggering)
        text = self._runner.run(
            agent=agent,
            subject=subject,
            triggering=triggering,
            history=history,
        )
        if not text:
            broadcast_agent_typing_stopped(
                subject=subject,
                triggering=triggering,
                agent_slug=slug,
                reason='no_reply',
            )
            return None

        return AgentComments.add(
            subject, subject_type_id=triggering.subject_type_id, subject_id=triggering.subject_id,
            agent_slug=slug, body=text,
        )

    @staticmethod
    def _load_agent(slug: str) -> 'BaseAgent':
        return agent_registry.get(slug)()

    @staticmethod
    def _recent_history(triggering: Comment) -> list[Comment]:
        qs = (
            Comment.objects
            .filter(
                subject_type_id=triggering.subject_type_id,
                subject_id=triggering.subject_id,
                deleted_at__isnull=True,
                created_at__lte=triggering.created_at,
            )
            .exclude(id=triggering.id)
            .select_related('author_user')
            .order_by('-created_at')[:HISTORY_LIMIT]
        )
        history = list(qs)
        history.reverse()
        return history
