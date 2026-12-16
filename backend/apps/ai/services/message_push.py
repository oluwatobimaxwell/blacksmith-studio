"""Realtime for chat messages.

A message goes to its conversation's channel, whole, when it is
written and again every time it changes, so an open thread renders it
without asking the API. Only participants can join that channel,
which keeps a DM between the people in it.

Each other person in the conversation also gets a short notice on
their own channel, so their unread badges and previews move even when
the thread is not open.
"""

from __future__ import annotations

from django.db import transaction

from apps.realtime_v2 import RealtimeBus

from apps.ai.models import Message, MessageRole


def broadcast_new_message(message: Message) -> None:
    """Send a freshly-saved message to its conversation.

    Only real conversational turns count — a human's message or an
    assistant reply that says something. Skipped:
      - internal tool-result rows (role=user, no sender), and
      - assistant rows that are pure tool calls with no visible text,
    so subscribers don't churn on plumbing mid-agent-turn.
    """
    is_human = (
        message.role == MessageRole.USER
        and message.sender_user_id is not None
    )
    is_spoken_assistant = (
        message.role == MessageRole.ASSISTANT
        and _has_text_block(message)
    )
    if not (is_human or is_spoken_assistant):
        return
    # Serialized after commit: attachments are saved after the message row.
    transaction.on_commit(lambda: _publish(message, 'created'))


def broadcast_message_updated(message: Message) -> None:
    """Send a message again after it changed: edited, unsent, or
    rewritten in place while an agent is still writing it."""
    transaction.on_commit(lambda: _publish(message, 'updated'))


def _has_text_block(message: Message) -> bool:
    blocks = message.content_blocks or []
    return any(
        isinstance(b, dict)
        and b.get('type') == 'text'
        and (b.get('text') or '').strip()
        for b in blocks
    )


def _publish(message: Message, action: str) -> None:
    from apps.ai.serializers import MessageSerializer

    conversation = message.conversation
    if conversation is None:
        return
    RealtimeBus.conversation.publish(
        conversation.id, action, message=MessageSerializer(message).data,
    )
    recipients = (
        conversation.participants
        .filter(user__isnull=False)
        .exclude(user_id=message.sender_user_id)
        .values_list('user_id', flat=True)
    )
    for user_id in recipients:
        RealtimeBus.conversation.publish_to_user(
            user_id, action,
            conversation_id=conversation.id,
            project_id=conversation.project_id,
        )
