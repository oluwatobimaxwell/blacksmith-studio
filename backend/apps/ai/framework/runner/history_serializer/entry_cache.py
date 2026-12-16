"""`SerializedEntryCache` — Redis-backed cache of one viewer's
per-message serialized history entries.

`HistorySerializer.serialize()` runs on every pass of a turn's tool
loop, and a fresh `HistorySerializer` is built for every turn — so a
long-lived conversation pays to re-fetch and re-process its entire
history over and over, the overwhelming majority of which hasn't
changed since the last time it was serialized.

This caches the *pre-repair* per-message entries: the output of
demotion, sanitation and attribution, before `OrphanToolRepair` and
`collapse_consecutive_same_role` run. Those two passes are sequence-
level — a boundary decision can depend on the very next message — and
are cheap pure-Python list work with no I/O, so they always rerun over
the full assembled list on every read rather than being cached
themselves.

Keyed per `(conversation, viewer AgentRun, shape)`. The shape is what
the history's attachments become for the model reading it: a file id
from one vendor's store means nothing to another's, and an entry kept
for a model of one shape fails every turn of a model of another. Demotion and attribution
both depend on which run is doing the viewing, via a comparison against
`AgentRun.id` — and that id is stable for the conversation's whole
life (`AgentRun` is unique per `(conversation, agent_slug)`, never
recreated per turn), so the key doesn't need to change turn to turn.

Invalidation is a generation counter rather than key deletion, bumped
by `invalidate()` whenever something makes a cached entry wrong rather
than merely stale:

  - a message's `content_blocks` changes (`edit_human_message`)
  - a new attachment lands anywhere in the conversation —
    `AttachmentInflater` rations its inline budget newest-first across
    every attachment-bearing message, so a fresh upload can change what
    an OLDER message's cached entry should contain
  - the conversation is cleared

A plain append needs no bump — it only ever extends the watermark.
Never bumped: a stale-but-not-wrong miss just costs one full rebuild,
so an unnecessary bump only wastes that rebuild, never returns a wrong
answer. A missing bump is the only failure mode that matters, so when
in doubt the right side to err on is bumping.

`read()` and `write()` replace a plain `get()`/`set()` pair so that one
`serialize()` call fetches the generation counter exactly once and
`write()` commits under that same value, instead of each method
re-fetching it independently — the read and the write of one call are
always for the same snapshot, so there is nothing to keep in step.

This is deliberately NOT cached on the instance across separate calls.
A `HistorySerializer` (and the cache it holds) lives for a whole turn's
tool loop, and an earlier version of this class memoized the reading
for that entire lifetime on the reasoning that nothing bumps it
mid-turn under normal operation. That is true for THIS turn's own
writes, but not for a concurrent request — another tab editing an
older message, or clearing the conversation, while this turn's tool
loop is still running. Memoized across the whole turn, every remaining
`serialize()` call in that loop would keep reading under the discarded
generation, silently ignoring an invalidation that had already landed.
Re-fetching once per call — rather than once per turn — is a small
enough cost that it isn't worth trading away for that failure mode.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.core.cache import cache

if TYPE_CHECKING:
    from apps.ai.framework.models import AgentRun, Conversation


#: Purely a performance ceiling on the entry cache — a miss costs one
#: full rebuild, so there is no correctness reason to keep this short.
ENTRY_TTL_SECONDS = 24 * 60 * 60

#: The generation counter never expires on its own. If it did, an old
#: cached value keyed on a coincidentally-regenerated number could be
#: served as if it were still valid.
_NEVER_EXPIRES = None


class SerializedEntryCache:
    def __init__(self, conversation: 'Conversation', run: 'AgentRun') -> None:
        self._conversation_id = conversation.pk
        self._run_id = run.pk

    def read(self, shape: str = '') -> tuple[int, dict[str, Any] | None]:
        """The generation this reading was taken under, and
        `{'watermark_id', 'watermark_created_at', 'entries'}` or `None`
        on a cold start, an eviction, or after an invalidating bump —
        the caller falls back to a full rebuild in every case, so a
        miss is never itself an error.

        Pass the generation straight back to `write()` if this call
        goes on to extend what it read. Fetching a fresh one there
        instead would mean the read and the write of one `serialize()`
        call could disagree about which generation is current, which
        defeats the reason `write()` takes it as a parameter at all."""
        generation = self._generation()
        return generation, cache.get(self._entry_key(generation, shape))

    def write(
        self,
        generation: int,
        *,
        shape: str = '',
        watermark_id: Any,
        watermark_created_at: Any,
        entries: list[dict[str, Any]],
    ) -> None:
        cache.set(
            self._entry_key(generation, shape),
            {
                'watermark_id': watermark_id,
                'watermark_created_at': watermark_created_at,
                'entries': entries,
            },
            ENTRY_TTL_SECONDS,
        )

    def _entry_key(self, generation: int, shape: str) -> str:
        return (
            f'history_serializer:{self._conversation_id}:'
            f'{self._run_id}:{generation}:{shape}'
        )

    def _generation(self) -> int:
        key = _generation_key(self._conversation_id)
        value = cache.get(key)
        if value is not None:
            return value
        # `add` rather than `set`: if another request seeded it first,
        # take that value rather than racing it back down to 1.
        cache.add(key, 1, _NEVER_EXPIRES)
        return cache.get(key) or 1

    @classmethod
    def invalidate(cls, conversation_id: Any) -> None:
        """Every viewer's cached prefix for this conversation stops
        matching on the next read. Stale entries under the old
        generation number are simply never looked up again and age out
        on their own TTL — nothing has to be deleted."""
        key = _generation_key(conversation_id)
        try:
            cache.incr(key)
        except ValueError:
            cache.add(key, 1, _NEVER_EXPIRES)


def _generation_key(conversation_id: Any) -> str:
    return f'history_serializer:gen:{conversation_id}'
