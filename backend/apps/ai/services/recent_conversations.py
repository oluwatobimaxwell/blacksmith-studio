"""`RecentConversations` — the threads someone was last talking in."""

from __future__ import annotations

from typing import Any

from django.db.models import QuerySet

from apps.ai.models import Conversation, ConversationKind, ConversationStatus

__all__ = ['RecentConversations']


class RecentConversations:
    """Someone's direct messages and channels on a project, most recently
    active first. Only threads something has been said in, and only open
    ones: an empty or archived thread is not a conversation to go back
    to. Ticket, meeting and learning threads have their own homes, so
    they are left out."""

    KINDS = (ConversationKind.ONE_TO_ONE, ConversationKind.CHANNEL)

    def of(self, conversations: QuerySet[Conversation], project_id: Any) -> QuerySet[Conversation]:
        """Narrow a caller's conversations (as the list endpoint builds
        them, with `activity_at` and `has_unread` on each) to the recent
        ones on one project."""
        return (
            conversations
            .filter(
                project_id=project_id,
                kind__in=self.KINDS,
                status=ConversationStatus.OPEN,
                last_message_at__isnull=False,
            )
            .order_by('-activity_at')
        )
