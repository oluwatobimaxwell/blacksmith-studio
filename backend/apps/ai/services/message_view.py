"""`MessageView` — the page a person's message was sent from, kept on it and told to the agent before it; and, in a
plain chat on a project, the chat named from its first message."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.utils.chat_title import chat_title

if TYPE_CHECKING:
    from apps.ai.models import Message

__all__ = ['MessageView']


class MessageView:
    def __init__(self, view: dict[str, Any]) -> None:
        self._view = view

    def keep(self, message: 'Message') -> None:
        """Once the message is saved: the page it was sent from on it, and a plain chat with no name yet named."""
        from apps.ai.models import ConversationKind

        if self._view:
            message.view = self._view
            message.save(update_fields=['view'])
        conversation = message.conversation
        if conversation.kind == ConversationKind.PROJECT_CHAT and not conversation.title:
            conversation.title = chat_title(message.get_search_text())
            if conversation.title:
                conversation.save(update_fields=['title', 'updated_at'])

    @staticmethod
    def spoken(message: 'Message', blocks: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """The message's blocks, its first text after a note of the page it was sent from, when it says anything."""
        if not message.view or message.conversation.project is None:
            return blocks
        first = next((i for i, block in enumerate(blocks) if isinstance(block, dict) and block.get('type') == 'text'), None)
        if first is None:
            return blocks
        from apps.sprints.services.page_views import PageViews

        out = list(blocks)
        out[first] = {**blocks[first], 'text': PageViews.spoken(message.conversation.project, message.view, blocks[first].get('text') or '')}
        return out
