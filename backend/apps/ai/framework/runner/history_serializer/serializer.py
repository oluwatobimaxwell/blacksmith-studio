"""`HistorySerializer` — DB messages → Anthropic-shaped history.

Orchestrates the protocol-shaping the LLM provider can't see for
itself, each piece owned by a collaborator in this package:
per-agent message demotion (here), attachment inflation
(`AttachmentInflater`), group-chat attribution (`AuthorAttributor`),
empty/oversized-block sanitation (`BlockSanitizer`), orphan tool-use
repair (`OrphanToolRepair`), consecutive-same-role collapse
(`collapse_consecutive_same_role`), and reusing what a previous call
already computed (`SerializedEntryCache`).

Two separate queries feed one `serialize()` call, deliberately not
one: `_rows_since` fetches only the messages persisted since the last
cached watermark — normally a handful — and is what the cache actually
saves. `_rows_with_attachments` is unrelated to the cache; it feeds
`AttachmentInflater.prepare()`, which rations its inline budget
newest-first across every attachment-bearing message in the whole
conversation, so it always has to see all of them regardless of what's
cached. Splitting it out means that query stays cheap on its own
terms too — most messages carry no attachment, so it no longer drags
every message's full `content_blocks` along just to check.

`serialize()` logs one DEBUG line per call — hit or miss, how many
entries were reused versus freshly processed. Same reasoning as SQL
query logging (`django.db.backends`, gated by `LOG_SQL`): one line per
call is exactly the kind of thing that's indispensable for an
afternoon of "why does this feel slow" and ruinous as an always-on
default, given `serialize()` runs on every pass of every turn's tool
loop. Off unless the caller turns `LOG_LEVEL` (or this logger
specifically) down to `DEBUG`.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from apps.ai.models import (
    ConversationKind,
    ConversationSummary,
    Message,
    MessageRole,
)
from apps.ai.framework.runner.attachment_inflater import AttachmentInflater
from apps.ai.framework.runner.history_serializer.attribution import AuthorAttributor
from apps.ai.framework.runner.history_serializer.block_sanitizer import BlockSanitizer
from apps.ai.framework.runner.history_serializer.entry_cache import SerializedEntryCache
from apps.ai.framework.runner.history_serializer.gap_marker import GapMarker
from apps.ai.framework.runner.history_serializer.orphan_repair import OrphanToolRepair
from apps.ai.framework.runner.history_serializer.role_alternation import collapse_consecutive_same_role

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation
    from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore

logger = logging.getLogger(__name__)

# Conversation kinds where more than one human might speak. Prefix
# each turn with the author so the model can attribute correctly.
# 1:1 stays clean — there's only one human, tagging every line adds
# noise without solving anything.
_GROUP_KINDS: frozenset[str] = frozenset({
    ConversationKind.GROUP,
    ConversationKind.CHANNEL,
    ConversationKind.KICKOFF,
})


class HistorySerializer:
    #: Ceiling on any single persisted text block — canonical value
    #: lives on `BlockSanitizer`; kept accessible here too since
    #: callers reasonably expect it alongside `serialize()`.
    MAX_TEXT_BLOCK_CHARS: int = BlockSanitizer.MAX_TEXT_BLOCK_CHARS

    def __init__(
        self,
        conversation: 'Conversation',
        run: 'AgentRun',
        *,
        inflater: AttachmentInflater | None = None,
        cache: SerializedEntryCache | None = None,
    ) -> None:
        self._conversation = conversation
        self._run = run
        self._is_group = conversation.kind in _GROUP_KINDS
        self._inflater = inflater or AttachmentInflater()
        self._attributor = AuthorAttributor(run)
        self._cache = cache or SerializedEntryCache(conversation, run)

    def serialize(self, *, media: bool = True, files: 'AnthropicFileStore | None' = None) -> list[dict[str, Any]]:
        """`media` is the target model's vision capability. Pass it
        through from the model that's about to receive this history —
        a text-only model 400s on an image block, and since attachments
        are re-inflated every turn that 400 never goes away on its
        own. `files` is that provider's file store, so its attachments go
        by an id it can open."""
        checkpoint = ConversationSummary.latest_for(self._conversation)
        self._inflater.prepare(self._rows_with_attachments(), media=media, files=files)
        shape = self._inflater.shape(media=media)
        generation, cached = self._cache.read(shape)
        new_rows = self._rows_since(cached, checkpoint)

        new_entries: list[dict[str, Any]] = []
        # Measured from the cached tail's last row, so a gap that
        # straddles the watermark still gets its marker.
        gaps = GapMarker(cached['watermark_created_at'] if cached else None)
        for m in new_rows:
            silence = gaps.advance(m.created_at)
            entry = self._serialize_message(m)
            entry['content'] = BlockSanitizer.sanitize(entry['content'])
            if not entry['content']:
                continue
            if self._is_group:
                entry['content'] = self._attributor.attribute(m, entry['content'])
            marker = GapMarker.entry(silence, entry['content'])
            if marker:
                new_entries.append(marker)
            new_entries.append(entry)

        entries = (cached['entries'] if cached else []) + new_entries
        if new_rows:
            # `generation` is the one `read()` just took its reading
            # under — not a fresh one — so this extends exactly the
            # snapshot it read, even if an invalidation lands on this
            # conversation the instant after.
            self._cache.write(
                generation,
                shape=shape,
                watermark_id=new_rows[-1].pk,
                watermark_created_at=new_rows[-1].created_at,
                entries=entries,
            )
        logger.debug(
            'history cache %s: conversation=%s run=%s generation=%s '
            'reused=%d fresh=%d total=%d',
            'hit' if cached is not None else 'miss',
            self._conversation.pk, self._run.pk, generation,
            len(cached['entries']) if cached else 0,
            len(new_entries), len(entries),
        )
        # The brief goes on AFTER the cache write, never inside it —
        # cached, it would be prepended again on the next call and
        # again on the one after that.
        replayed = (
            entries if checkpoint is None
            else self._open_with_brief(checkpoint, entries)
        )
        serialized = OrphanToolRepair.repair(replayed)
        return collapse_consecutive_same_role(serialized)

    def _rows_since(
        self,
        cached: dict[str, Any] | None,
        checkpoint: 'ConversationSummary | None' = None,
    ) -> list[Message]:
        """Everything not already reflected in `cached` — the whole
        conversation on a cold start, otherwise just what's new since
        its watermark.

        `created_at__gte` plus an explicit exclusion rather than
        `created_at__gt`, because two rows can share a timestamp: under
        `__gt` a message tying with the watermark would vanish from the
        model's view entirely, while under this form it is re-fetched
        and simply produces the same entry again. Redundancy is a far
        cheaper mistake than silence."""
        qs = (
            self._conversation.messages
            .order_by('created_at')
            .select_related('sender_user', 'produced_by_run')
            .prefetch_related('attachments')
        )
        if checkpoint is not None:
            qs = checkpoint.tail_of(qs)
        if cached is not None:
            qs = qs.filter(
                created_at__gte=cached['watermark_created_at'],
            ).exclude(pk=cached['watermark_id'])
        return list(qs)

    @classmethod
    def _open_with_brief(
        cls,
        checkpoint: 'ConversationSummary',
        entries: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Put the brief in front of the stretch that still travels
        verbatim, trimming any `tool_result` the tail opens with.

        The compactor picks its cut so that can't happen, but a
        checkpoint outlives the code that wrote it — and a
        `tool_result` whose `tool_use` has been folded away is a 400 on
        every subsequent turn, which is the un-recoverable state
        compaction exists to avoid."""
        tail = list(entries)
        while tail and tail[0].get('role') == 'user':
            kept = [
                b for b in tail[0]['content']
                if not (isinstance(b, dict) and b.get('type') == 'tool_result')
            ]
            if kept == list(tail[0]['content']):
                break
            if kept:
                tail[0] = {'role': 'user', 'content': kept}
                break
            tail.pop(0)
        return [cls._brief_entry(checkpoint), *tail]

    @staticmethod
    def _brief_entry(
        checkpoint: 'ConversationSummary',
    ) -> dict[str, Any]:
        return {
            'role': 'user',
            'content': [{
                'type': 'text',
                'text': (
                    '[EARLIER CONVERSATION — COMPACTED]\n'
                    f'The first {checkpoint.folded_message_count} messages of '
                    'this conversation were folded into the brief below so it '
                    'could continue past the context window. They still exist '
                    "and are still on everyone's screen; they are simply no "
                    'longer replayed in full. Treat the brief as things you '
                    'already know and have already discussed — do not greet '
                    'anyone as if this were a new conversation, and do not '
                    'mention the compaction unless you are asked about it.'
                    f'\n\n{checkpoint.summary_text}\n'
                    '[END OF BRIEF — the verbatim conversation continues below]'
                ),
            }],
        }

    def _rows_with_attachments(self) -> list[Message]:
        """Only messages that actually carry a file. Deliberately not
        scoped by the cache watermark — see the module docstring for
        why `AttachmentInflater` always needs the full set.

        This runs on every `serialize()` call, cache hit or not, so the
        `exists()` check earns its keep: most conversations never carry
        an attachment, and `exists()` is a cheap indexed lookup next to
        the `distinct()` + prefetch below, which pulls and materialises
        every attachment-bearing row whether or not there turns out to
        be one."""
        qs = self._conversation.messages.filter(attachments__isnull=False)
        if not qs.exists():
            return []
        return list(
            qs.order_by('created_at')
            .prefetch_related('attachments')
            .distinct()
        )

    def _serialize_message(self, message: Message) -> dict[str, Any]:
        # Another agent's assistant turn looks like external input to
        # this viewer. Demote to user role for the Anthropic protocol.
        # Strip assistant-only blocks (`tool_use`, `tool_result`,
        # `thinking`, `redacted_thinking`) — they only make sense on
        # an assistant message, and Anthropic returns 400 if any of
        # them appear under role `user`. Plain text carries forward
        # so the new agent still sees what was said.
        if (
            message.role == MessageRole.ASSISTANT
            and message.produced_by_run_id
            and message.produced_by_run_id != self._run.id
        ):
            return {
                'role': 'user',
                'content': self._strip_assistant_only_blocks(
                    message.content_blocks,
                ),
            }
        if message.role == MessageRole.USER:
            # A tool-result message produced by another run is also
            # invalid here — the matching `tool_use` in the assistant
            # turn it was answering belonged to a different agent's
            # context. Drop those blocks; keep human text.
            inflated = self._inflate_user_blocks(message)
            if (
                message.produced_by_run_id
                and message.produced_by_run_id != self._run.id
            ):
                inflated = self._strip_assistant_only_blocks(inflated)
            return {'role': 'user', 'content': inflated}
        return {'role': message.role, 'content': message.content_blocks}

    def _inflate_user_blocks(self, message: Message) -> list[dict[str, Any]]:
        """Persisted text blocks plus whatever this message's
        attachments contribute. Bodies are never persisted — see
        `AttachmentInflater` for why, and for the budget they're
        inflated under."""
        from apps.ai.services.message_view import MessageView

        blocks = MessageView.spoken(message, list(message.content_blocks or []))
        blocks.extend(self._inflater.blocks_for(message))
        return blocks

    @classmethod
    def _strip_assistant_only_blocks(
        cls,
        blocks: list[dict[str, Any]] | Any,
    ) -> list[dict[str, Any]]:
        return BlockSanitizer.strip_assistant_only(blocks)

    @staticmethod
    def _collapse_consecutive_same_role(
        serialized: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        return collapse_consecutive_same_role(serialized)
