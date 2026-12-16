"""`HistoryCompactor` — folds the oldest stretch of a conversation into
prose when the thread no longer fits the model's context window.

The budget is the model's window less everything in the request that
is not the conversation (see `ContextBudget`). While the history fits
that, nothing happens. Once it does not, the oldest messages are
summarised and a `ConversationSummary` checkpoint is written;
`HistorySerializer` replays the brief in their place and everything
after it verbatim.

Nothing is deleted. The messages stay in the table and on the reader's
screen — they just stop being re-uploaded to the model.

Folding is deep rather than frequent. Trimming to just under the
budget would fold again on the very next turn, and each fold costs a
summariser call and invalidates the provider's prompt cache for the
whole prefix. Cutting back to `RETAIN_RATIO` of the budget buys many
turns of stable, cached prefix per fold.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from apps.ai.models import ConversationSummary
from apps.ai.framework.runner.recorded_usage import RecordedUsage
from apps.ai.framework.runner.token_estimate import TokenEstimator
from apps.ai.framework.runner.history_serializer.entry_cache import SerializedEntryCache
from apps.ai.framework.runner.history_serializer.summarizer import CompactionSummarizer
from apps.ai.framework.runner.history_serializer.transcript import TranscriptRenderer

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation, Message
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.models.providers.base import LLMProvider

logger = logging.getLogger(__name__)


class HistoryCompactor:
    #: Share of the message budget the verbatim tail is cut back to.
    #: The gap between this and the budget is the headroom the thread
    #: grows into before the next fold.
    RETAIN_RATIO: float = 0.6

    #: Never fold the thread down past this many recent messages,
    #: whatever the arithmetic says — one enormous message must not be
    #: able to reduce a conversation to "the brief and one turn".
    MIN_KEPT_MESSAGES: int = 10

    #: Below this, folding would spend a summariser call to reclaim a
    #: rounding error.
    MIN_FOLDED_MESSAGES: int = 6

    def __init__(
        self,
        conversation: 'Conversation',
        run: 'AgentRun',
        *,
        ctx: 'AgentContext | None' = None,
        recorded: 'RecordedUsage | None' = None,
    ) -> None:
        self._conversation = conversation
        self._run = run
        self._ctx = ctx
        # Shared with the budget guard when the runner builds both, so
        # a fold invalidates the reading for each of them at once.
        self._recorded = recorded or RecordedUsage(conversation)
        # One attempt per turn. The runner asks on every pass of its
        # tool loop, and an attempt that produced no checkpoint will
        # produce none on the next pass either — the history has grown
        # by one tool result.
        self._attempted = False

    def compact_if_needed(
        self,
        *,
        provider: 'LLMProvider',
        messages: list[dict[str, Any]],
        budget: int,
        overhead: int = 0,
        protect_from: 'Message | None' = None,
    ) -> bool:
        """Fold the oldest history when `messages` no longer fits
        `budget`. Returns whether a checkpoint was written — the caller
        re-serializes when it did.

        `overhead` is what the system prompt and tool specs cost. The
        provider's recording covers the whole request, `budget` covers
        the messages alone, so the overhead comes off the recording to
        compare like with like — otherwise a large persona would look
        like an oversized conversation and fold a thread that fits.

        `protect_from` is the turn in flight: it and anything after it
        are never folded, so a fold can't land inside a tool loop that
        is mid-protocol.
        """
        if self._attempted:
            return False
        estimated = TokenEstimator.for_messages(messages)
        recorded = max(0, self._recorded.last_input_tokens() - overhead)
        used = max(estimated, recorded)
        if used <= budget:
            return False
        self._attempted = True

        rows = self._foldable_rows(protect_from)
        # `_weigh` speaks in raw estimates, so the target is converted
        # into the same units rather than every row being scaled up
        # into the measured ones. Same ratio either way, one
        # multiplication instead of one per row.
        scale = used / max(1, estimated)
        boundary = self._boundary(
            rows, target=int(budget * self.RETAIN_RATIO / scale),
        )
        if boundary is None:
            logger.info(
                'history compaction: conversation %s is over budget '
                '(~%s of %s tokens) but has nothing foldable',
                self._conversation.pk, used, budget,
            )
            return False

        folded = rows[:boundary]
        previous = ConversationSummary.latest_for(self._conversation)
        summary = CompactionSummarizer(provider).summarize(
            transcript=TranscriptRenderer(folded).render(),
            previous=previous.summary_text if previous else '',
            topic=self._conversation.topic or self._conversation.title,
            usage_scope=self._usage_scope(),
        )
        if not summary:
            # The summariser logged why. Carrying on with the full
            # history is the safe failure: the guard may still refuse
            # the turn, but nothing has been lost.
            return False

        # Reported in the same units the boundary was chosen in, so
        # the log and the stored figure match the decision.
        reclaimed = int(sum(self._weigh(m) for m in folded) * scale)
        ConversationSummary.objects.create(
            conversation=self._conversation,
            covers_through=folded[-1],
            summary_text=summary,
            folded_message_count=len(folded),
            folded_token_estimate=reclaimed,
        )
        # The cached prefix still holds the entries just folded away.
        # Drop it so the next serialization rebuilds from the
        # checkpoint forward.
        SerializedEntryCache.invalidate(self._conversation.pk)
        # Every recording predates this checkpoint now, so none of
        # them describes the thread any more.
        self._recorded.invalidate()
        logger.info(
            'history compaction: folded %s messages (~%s tokens) in '
            'conversation %s; %s left verbatim, budget %s',
            len(folded), reclaimed, self._conversation.pk,
            len(rows) - boundary, budget,
        )
        return True

    def _foldable_rows(
        self, protect_from: 'Message | None',
    ) -> 'list[Message]':
        qs = (
            self._conversation.messages
            .order_by('created_at')
            .select_related('sender_user', 'produced_by_run')
            .prefetch_related('attachments')
        )
        checkpoint = ConversationSummary.latest_for(self._conversation)
        if checkpoint is not None:
            qs = checkpoint.tail_of(qs)
        if protect_from is not None:
            qs = qs.filter(created_at__lt=protect_from.created_at)
        return list(qs)

    def _boundary(
        self, rows: 'list[Message]', *, target: int,
    ) -> int | None:
        """How many of `rows` to fold, or None when folding wouldn't
        help. The index returned is the first message kept verbatim."""
        if len(rows) <= self.MIN_FOLDED_MESSAGES:
            return None
        boundary = self._fill_from_newest(rows, target)
        # However the arithmetic lands, keep a floor of recent turns.
        boundary = min(boundary, max(0, len(rows) - self.MIN_KEPT_MESSAGES))
        # A kept message opening with a `tool_result` points at a
        # `tool_use` about to stop existing, and the provider rejects
        # the pairing. Move the cut forward to a clean turn — it may
        # eat into the floor, but it must never swallow the tail.
        while boundary < len(rows) and self._opens_with_tool_result(
            rows[boundary],
        ):
            boundary += 1
        if boundary >= len(rows) or boundary < self.MIN_FOLDED_MESSAGES:
            return None
        return boundary

    def _fill_from_newest(self, rows: 'list[Message]', target: int) -> int:
        """Walk back from the newest message until the kept tail fills
        `target`; everything older is the fold."""
        kept = 0
        for index in range(len(rows) - 1, -1, -1):
            kept += self._weigh(rows[index])
            if kept > target:
                return index + 1
        return 0

    @staticmethod
    def _weigh(message: 'Message') -> int:
        """What this message costs the model, attachments included —
        their bodies live in storage and are inflated at serialization
        time, so `content_blocks` alone reads them as free."""
        total = TokenEstimator.for_blocks(message.content_blocks)
        for attachment in message.attachments.all():
            total += (
                attachment.extracted_bytes // 4
                if attachment.extracted_bytes
                else TokenEstimator.MEDIA_BLOCK_TOKENS
            )
        return total

    @staticmethod
    def _opens_with_tool_result(message: 'Message') -> bool:
        return any(
            isinstance(b, dict) and b.get('type') == 'tool_result'
            for b in (message.content_blocks or [])
        )

    def _usage_scope(self):
        from apps.ai.framework.models.usage_scope import UsageScope

        return UsageScope(
            user=getattr(self._ctx, 'user', None),
            project=getattr(self._ctx, 'project', None),
            conversation=self._conversation,
            agent_run=self._run,
        )
