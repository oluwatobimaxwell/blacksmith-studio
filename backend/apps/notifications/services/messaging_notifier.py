"""Edge-of-app helper: convert a fresh assistant message in a channel
into a `CHANNEL_MENTIONED` dispatch when it pings the apprentice.

Lives in `apps.notifications.services` rather than inside the ai
runner so the runner doesn't grow a dependency on notification
shape. The runner just hands us the message and we decide whether
to fire."""

from __future__ import annotations

import logging
from datetime import timedelta

from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.messaging.helpers import mentions_apprentice
from apps.notifications.services.dispatcher import NotificationDispatcher

logger = logging.getLogger(__name__)

# 5-minute bucket so repeated mentions inside the same window roll
# up into a single notification per channel per user. Time is the
# unix-seconds floor — receipt uniqueness handles the dedupe.
_MENTION_BUCKET_SECONDS: int = 5 * 60


class MessagingNotifier:
    """Stateless façade so call sites don't import the dispatcher
    + helpers directly. Keeps `notify_assistant_posted` the only
    public surface the runner reaches for."""

    def notify_assistant_posted(self, message) -> None:
        """Inspect a freshly persisted assistant message; dispatch
        CHANNEL_MENTIONED for each apprentice it pings."""
        try:
            convo = message.conversation
        except Exception:
            return
        from apps.ai.models import ConversationKind
        if convo.kind != ConversationKind.CHANNEL:
            return

        text = self._message_text(message)
        if not text:
            return

        sender_label = self._sender_label(message)
        sender_slug = self._sender_slug(message)
        author_user_id = message.sender_user_id
        # Each apprentice is a ConversationParticipant with `user`
        # set. There's typically one today, but the loop tolerates
        # more so multi-human channels don't silently self-notify.
        for participant in self._human_participants(convo):
            user = participant.user
            if user is None:
                continue
            # Never mention the author. Today only one human per convo,
            # so this is dormant — but the day multi-human channels
            # ship, this prevents self-notifications.
            if author_user_id is not None and user.pk == author_user_id:
                continue
            if not mentions_apprentice(text, first_name=user.first_name or ''):
                continue
            if self._already_seen(participant, message):
                continue
            self._dispatch(
                user=user,
                conversation=convo,
                message=message,
                sender_label=sender_label,
                sender_slug=sender_slug,
                snippet=text,
            )

    @staticmethod
    def _message_text(message) -> str:
        from apps.ai.utils import text_from_blocks
        return text_from_blocks(message.content_blocks).strip()

    @staticmethod
    def _sender_label(message) -> str:
        """Display label for the message's author — agent name or
        slug for assistant rows; fall back to 'a teammate'."""
        run = message.produced_by_run
        if run is None:
            return 'A teammate'
        slug = run.agent_slug or ''
        if not slug:
            return 'A teammate'
        try:
            from apps.ai.utils.agent_identity import agent_display_label
            return agent_display_label(slug)
        except Exception:
            return slug.title()

    @staticmethod
    def _sender_slug(message) -> str:
        """Stable agent slug for the author — used in the email
        template to render the sender's avatar. Empty when the
        author isn't an agent (e.g. a human teammate in the future
        multi-human channel world)."""
        run = message.produced_by_run
        return (run.agent_slug or '') if run is not None else ''

    @staticmethod
    def _human_participants(conversation):
        from apps.ai.models import ConversationParticipant
        return (
            ConversationParticipant.objects
            .filter(conversation=conversation, user__isnull=False)
            .select_related('user')
        )

    @staticmethod
    def _already_seen(participant, message) -> bool:
        last_read = participant.last_read_at
        if last_read is None:
            return False
        return last_read >= message.created_at

    def _dispatch(
        self, *, user, conversation, message, sender_label: str,
        sender_slug: str, snippet: str,
    ) -> None:
        bucket = int(timezone.now().timestamp() // _MENTION_BUCKET_SECONDS)
        subject_id = (
            f'{conversation.pk}:{user.pk}:{bucket}'
        )
        # Channels can span a workspace (no project), so `project` /
        # `workspace_id` are best-effort — the URL builders drop empty
        # segments cleanly.
        project = conversation.project
        NotificationDispatcher().dispatch(
            user=user,
            event=NotificationEvent.CHANNEL_MENTIONED,
            subject_id=subject_id,
            context={
                'conversation_id': str(conversation.pk),
                'project_id': str(conversation.project_id or ''),
                'workspace_id': (
                    str(project.organization_id) if project else ''
                ),
                'sender_agent_slug': sender_slug,
                'message_id': str(message.pk),
                'sender_label': sender_label,
                'snippet': snippet[:240],
            },
        )
