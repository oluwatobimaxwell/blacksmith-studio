"""`RecordedUsage` — what the provider itself charged for the last turn.

Read from `LLMUsage`, not from `Message.input_tokens`. That column
looks like the obvious source and is the wrong one: `ProviderResponse`
documents `input_tokens` as excluding cache reads, and the runner asks
for `cache_prefix=True` on every call, so on a long Anthropic thread
almost the entire prompt is reported under `cache_read_input_tokens`
and the persisted figure is a few hundred tokens. It is also not the
same quantity across vendors — OpenAI maps it from `prompt_tokens`,
which *includes* cached tokens. `LLMUsage` carries all three columns,
so summing them gives one number that means the same thing everywhere.

It matters because the local estimate is a chars-per-token ratio, and
a ratio's error scales with the content. Four characters per token is
about right for English prose but under-counts source code by roughly
a quarter and dense JSON by more, and a chat history in this product
is full of both. Under-counting is the dangerous direction: it reads
as "this still fits" right up until the provider disagrees.

Recordings older than the newest checkpoint are ignored. Such a row
describes a request that still carried the history since folded away,
so trusting it would refuse — or re-fold — a thread that has already
been cut down. That also means a fold needs no separate signal: once
the checkpoint is written, every prior recording stops counting.

Memoised per instance. One turn's tool loop asks up to eight times and
the answer cannot change unless a fold lands, which calls
`invalidate()`.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.models import ConversationSummary, LLMUsage, LLMUsageKind

if TYPE_CHECKING:
    from apps.ai.models import Conversation


class RecordedUsage:
    def __init__(self, conversation: 'Conversation') -> None:
        self._conversation = conversation
        self._cached: int | None = None

    def last_input_tokens(self) -> int:
        """Input tokens the provider counted for the most recent agent
        turn in this conversation — fresh, cached and cache-writing
        alike — or 0 when it has not had one yet.

        Output is excluded: this answers "how big was the request",
        which is what a context window bounds. Only `AGENT_TURN` rows
        count; a router pick or a compaction call is a separate,
        much smaller request that would understate the thread."""
        if self._cached is None:
            self._cached = self._read()
        return self._cached

    def invalidate(self) -> None:
        """Called after a fold. The next read re-runs against the new
        checkpoint and finds nothing newer, which is the honest
        answer: no recording describes the thread's new shape yet."""
        self._cached = None

    def _read(self) -> int:
        rows = LLMUsage.objects.filter(
            conversation=self._conversation,
            kind=LLMUsageKind.AGENT_TURN,
        )
        checkpoint = ConversationSummary.latest_for(self._conversation)
        if checkpoint is not None:
            rows = rows.filter(created_at__gt=checkpoint.created_at)
        row = (
            rows
            .order_by('-created_at')
            .values('input_tokens', 'cached_input_tokens',
                    'cache_creation_input_tokens')
            .first()
        )
        if row is None:
            return 0
        return (
            row['input_tokens']
            + row['cached_input_tokens']
            + row['cache_creation_input_tokens']
        )
