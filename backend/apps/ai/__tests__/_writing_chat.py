"""For the writing tests: a plain chat on a project whose latest message came from an editor."""

from __future__ import annotations

from typing import Any

from apps.ai.models import (
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
)

__all__ = ['WritingChat']


class WritingChat:
    @staticmethod
    def sent_from(user: Any, project: Any, view: dict[str, Any]) -> Conversation:
        """A plain chat of `user`'s on `project`, its one message sent from `view`."""
        chat = Conversation.objects.create(kind=ConversationKind.PROJECT_CHAT, project=project)
        ConversationParticipant.objects.create(conversation=chat, user=user)
        Message.objects.create(
            conversation=chat, role=MessageRole.USER, sender_user=user, view=view,
            content_blocks=[{'type': 'text', 'text': 'Write it.'}],
        )
        return chat
