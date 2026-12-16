"""`ConversationClearService` — wipe a thread's history, for the
reader and for the model alike.

"Clear history" has to mean both halves. The `Message` rows are what
the client renders *and* what `HistorySerializer` replays to the model
on every turn, so deleting them empties the transcript and the agent's
memory of it in one move — no read path left to filter.

`HistorySerializer` also keeps a `SerializedEntryCache` of what it
last computed, keyed on the conversation and a watermark into its
messages. Deleting the rows doesn't touch that cache — its watermark
just stops matching anything, but nothing about an empty message table
tells the cache the watermark itself has gone stale rather than simply
having nothing new after it — so this is the one consumer that has to
be told explicitly rather than falling out of "no rows left to read."

Deliberately a hard delete: the alternative, a `cleared_at` watermark,
leaves the rows in place and makes every future reader responsible for
excluding them. One consumer that forgets — the serializer, unread
counts, embeddings, a wrap-up sweep — and the history the user asked
us to forget walks back into the model's context.

Who may do it lives in `ConversationAuthority`, shared with archiving —
both decide the fate of a room rather than take part in it.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from django.db import transaction
from django.utils import timezone

from apps.ai.framework.runner import SerializedEntryCache
from apps.ai.models import (
    AgentRun,
    AgentRunStatus,
    Conversation,
    ConversationParticipant,
    Message,
    MessageAttachment,
)
from apps.ai.services.conversation_authority import ConversationAuthority
from apps.ai.services.exceptions import ConversationAccessDenied, ConversationClearForbidden

if TYPE_CHECKING:
    from apps.users.models import CustomUser

logger = logging.getLogger(__name__)


class ConversationClearService:
    def __init__(self, capabilities=None, file_stores=None) -> None:
        self._authority = ConversationAuthority(capabilities)
        self._file_stores = file_stores

    def clear(
        self, *, user: 'CustomUser', conversation_id: str,
    ) -> Conversation:
        conversation = self._fetch(conversation_id)
        self._authorize(user=user, conversation=conversation)

        remote = self._remote_handles(conversation)
        with transaction.atomic():
            Message.objects.filter(conversation=conversation).delete()
            self._reset_runs(conversation)
            self._reset_watermarks(conversation)
            # Only once the delete is committed — a rolled-back clear
            # must not invalidate a cache that was never actually wrong.
            transaction.on_commit(
                lambda: SerializedEntryCache.invalidate(conversation.pk),
            )
            # Only once the delete is committed. A rolled-back clear
            # that had already destroyed the S3 objects would leave
            # messages pointing at files that no longer exist.
            transaction.on_commit(lambda: self._purge_remote(remote))

        conversation.refresh_from_db()
        logger.info(
            'conversation cleared: id=%s kind=%s by user=%s',
            conversation.pk, conversation.kind, user.pk,
        )
        return conversation

    # ── authorisation ─────────────────────────────────────────────────

    def _authorize(
        self, *, user: 'CustomUser', conversation: Conversation,
    ) -> None:
        result = self._authority.may_clear(user=user, conversation=conversation)
        if result.state:
            return
        # Someone in the room who simply lacks the authority gets a
        # straight 403. Someone with no relationship to the thread at
        # all gets the same answer as if it didn't exist.
        if self._authority.is_participant(user=user, conversation=conversation):
            raise ConversationClearForbidden(result.reason)
        raise ConversationAccessDenied(
            f'Conversation {conversation.pk} does not exist or is not yours.',
        )

    # ── the wipe ──────────────────────────────────────────────────────

    def _remote_handles(self, conversation: Conversation) -> list[dict[str, str]]:
        """The storage name and every vendor's file id for each attachment
        on the thread, read before the rows go away. Only those columns,
        so no need to build whole model instances for them."""
        fields = [store.FILE_ID_FIELD for store in self._file_stores_instance()]
        return list(
            MessageAttachment.objects
            .filter(message__conversation=conversation)
            .values('file', *fields)
        )

    def _purge_remote(self, handles: list[dict[str, str]]) -> None:
        """Delete the bytes behind the rows. Best effort throughout —
        the history is already gone, and a stranded object is a storage
        cost, not a correctness problem."""
        from django.core.files.storage import default_storage

        for handle in handles:
            storage_name = handle['file']
            if storage_name:
                try:
                    default_storage.delete(storage_name)
                except Exception:
                    logger.warning(
                        'clear: could not delete stored file %s',
                        storage_name, exc_info=True,
                    )
            for store in self._file_stores_instance():
                if handle[store.FILE_ID_FIELD]:
                    store.delete(handle[store.FILE_ID_FIELD])

    @staticmethod
    def _reset_runs(conversation: Conversation) -> None:
        """An agent's run carries the residue of the conversation it
        just forgot — a failure from a turn that no longer exists, and
        token totals for messages that are gone. Put it back to how it
        looked before anyone spoke."""
        AgentRun.objects.filter(conversation=conversation).update(
            status=AgentRunStatus.IDLE,
            error_message='',
            total_input_tokens=0,
            total_output_tokens=0,
        )

    @staticmethod
    def _reset_watermarks(conversation: Conversation) -> None:
        Conversation.objects.filter(pk=conversation.pk).update(
            last_message_at=None,
        )
        # Read *now*, so an empty thread doesn't read as unread; no
        # session left to wrap up, so that stamp goes back to null.
        ConversationParticipant.objects.filter(
            conversation=conversation, user__isnull=False,
        ).update(last_read_at=timezone.now(), last_wrapped_up_at=None)

    # ── collaborators ─────────────────────────────────────────────────

    def _file_stores_instance(self):
        """Every vendor an attachment may have been uploaded to."""
        if self._file_stores is None:
            from apps.ai.framework.models.providers import AnthropicFileStore, DeepSeekFileStore
            self._file_stores = [AnthropicFileStore(), DeepSeekFileStore()]
        return self._file_stores

    @staticmethod
    def _fetch(conversation_id: str) -> Conversation:
        """Fetched without a participant filter on purpose: academy
        staff may clear a channel they were never a member of. The
        authorisation check below is the gate, not this query."""
        try:
            return (
                Conversation.objects
                .select_related('project')
                .get(pk=conversation_id)
            )
        except (Conversation.DoesNotExist, ValueError, TypeError) as exc:
            raise ConversationAccessDenied(
                f'Conversation {conversation_id} does not exist or is '
                f'not yours.',
            ) from exc
