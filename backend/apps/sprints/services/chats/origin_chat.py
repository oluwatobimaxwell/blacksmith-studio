"""`OriginChat` — the plain chat a studio chat was started from: checked as the person's own on the project, and read
to the studio's agent as a transcript on its first turn."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['OriginChat']

#: The most of the plain chat the studio's first prompt carries, its latest part kept.
MAX_CHARS = 30_000
#: The latest messages read for it, so a long chat is not read whole to keep its end.
MAX_MESSAGES = 200


class OriginChat:
    @staticmethod
    def of_person(project: Any, user: Any) -> Any:
        """The person's plain chats on the project."""
        from apps.ai.models import Conversation, ConversationKind

        return Conversation.objects.filter(
            project=project, kind=ConversationKind.PROJECT_CHAT, participants__user=user,
        ).distinct()

    @staticmethod
    def of(project: Any, user: Any, conversation_id: Any) -> Any:
        """The person's plain chat on the project by its id; refused when it is not one."""
        conversation = OriginChat.of_person(project, user).filter(pk=conversation_id).first()
        if conversation is None:
            raise TaskMutationError('That chat is not one of yours on this project.')
        return conversation

    @staticmethod
    def transcript(session: Any) -> str:
        """What was said in the chat the session was started from, oldest first; '' for one started in the studio."""
        if session.origin_conversation_id is None:
            return ''
        from apps.ai.framework.runner.history_serializer.transcript import TranscriptRenderer

        latest = list(
            session.origin_conversation.messages.filter(deleted_at__isnull=True)
            .select_related('sender_user', 'produced_by_run').order_by('-created_at')[:MAX_MESSAGES],
        )
        messages = latest[::-1]
        text = TranscriptRenderer(messages).render()
        return text if len(text) <= MAX_CHARS else f'[the earlier part was left out]\n\n{text[-MAX_CHARS:]}'
