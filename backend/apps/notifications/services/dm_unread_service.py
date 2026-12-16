"""`DmUnreadService` — per-user unread 1:1 message rows.

The single implementation of "what counts as an unread DM": both the
morning digest and `dm_unread_digest_sweep` (which still writes the
in-app receipt) read through here, so the email and the inbox row can
never disagree about the rule or the preview length.
"""

from __future__ import annotations

from datetime import datetime, timezone as dt_tz
from typing import Any

from django.db.models import F, OuterRef, Prefetch, Q, Subquery

# Max preview length per row — keeps the email + inbox readable.
_PREVIEW_CHARS: int = 140


class DmUnreadService:
    def rows_for(self, user) -> list[dict[str, Any]]:
        """One row per DM with at least one message after the user's
        `last_read_at`, heaviest first."""
        from apps.ai.models import (
            Conversation,
            ConversationKind,
            ConversationParticipant,
            Message,
        )

        my_last_read = ConversationParticipant.objects.filter(
            conversation=OuterRef('pk'), user=user,
        ).values('last_read_at')[:1]

        dms = (
            Conversation.objects
            .filter(
                participants__user=user,
                kind=ConversationKind.ONE_TO_ONE,
                last_message_at__isnull=False,
            )
            .annotate(_last_read_at=Subquery(my_last_read))
            .filter(
                Q(_last_read_at__isnull=True)
                | Q(last_message_at__gt=F('_last_read_at')),
            )
            # Every row reads the participant list (for the agent slug
            # and the human fallback label). Without this each one is a
            # fresh query per conversation, per recipient, per morning.
            .prefetch_related(Prefetch(
                'participants',
                queryset=ConversationParticipant.objects.select_related('user'),
            ))
            .distinct()
        )

        rows: list[dict[str, Any]] = []
        for dm in dms:
            cutoff = dm._last_read_at or datetime(1970, 1, 1, tzinfo=dt_tz.utc)
            unread_qs = Message.objects.filter(
                conversation=dm, created_at__gt=cutoff,
            ).exclude(sender_user=user)
            count = unread_qs.count()
            if count <= 0:
                continue
            slug = self._agent_slug(dm)
            last_msg = unread_qs.order_by('-created_at').first()
            rows.append({
                'agent_slug': slug,
                'agent_label': self._label(dm, user, slug),
                'unread_count': count,
                'preview': self._preview(last_msg),
                'conversation_id': str(dm.pk),
                'project_id': str(dm.project_id or ''),
            })
        rows.sort(key=lambda r: r['unread_count'], reverse=True)
        return rows

    # ── internals ────────────────────────────────────────────────────

    @staticmethod
    def _agent_slug(conversation) -> str:
        for participant in conversation.participants.all():
            if participant.is_agent:
                return participant.agent_slug
        return ''

    def _label(self, conversation, user, slug: str) -> str:
        """Agent DMs label with the agent's display name. Human↔human
        DMs carry no agent — label with the other person's name and
        leave the slug blank (the email falls back to initials)."""
        from apps.ai.utils.agent_identity import agent_display_label

        if slug:
            return agent_display_label(slug) or slug.title()
        return self._human_label(conversation, user)

    @staticmethod
    def _human_label(conversation, user) -> str:
        from apps.users.serializers._utils import user_display_name

        for participant in conversation.participants.all():
            if (
                participant.user_id
                and participant.user_id != user.id
                and participant.user is not None
            ):
                return user_display_name(participant.user)
        return 'A teammate'

    @staticmethod
    def _preview(message) -> str:
        if message is None:
            return ''
        from apps.ai.utils import text_from_blocks

        text = text_from_blocks(message.content_blocks).strip()
        if len(text) <= _PREVIEW_CHARS:
            return text
        return text[:_PREVIEW_CHARS - 1].rstrip() + '…'
