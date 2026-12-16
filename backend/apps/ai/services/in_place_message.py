"""`InPlaceMessage` — a message in the thread before the work starts,
rewritten as the work moves, ending as its result.

Slow work — a run over the repository — takes minutes. Without
something in the thread for that whole time, the person who asked sees
their question, a promise, and then nothing, with no way to tell a slow
answer from a lost one. So the answer is a message from the first
second, edited in place rather than replaced: the thread never shows
two turns for one ask.

Two subclasses say what the message says while it runs and when it
fails; this owns the invariant they share — it is never left saying
"working" forever. `opened()` closes with the failure line if the body
raises or forgets to close, so a job that dies still replies.

`message.created` fans out the opening line; every rewrite after it
needs `broadcast_message_updated`, because the post-save receiver
deliberately only fires on creation.
"""

from __future__ import annotations

import logging
import time
from contextlib import contextmanager
from typing import Any, ClassVar, Iterable, Iterator

from django.db import transaction
from django.utils import timezone

from apps.ai.services.progress_line import ProgressLine

__all__ = ['InPlaceMessage']

logger = logging.getLogger(__name__)

#: Seconds between rewrites. A run can touch a dozen files in a
#: second, and each rewrite is a save and a fan-out to every
#: participant; a line that flickers faster than it reads is worse
#: than one that lags slightly behind.
MIN_SECONDS_BETWEEN_UPDATES = 2.0


class InPlaceMessage:
    opening: ClassVar[str]
    unavailable: ClassVar[str]

    def __init__(self, conversation: Any, run: Any = None) -> None:
        self._conversation = conversation
        self._run = run
        self._message: Any = None
        self._last_write = 0.0
        self._shown = ''
        self._closed = False

    def open(self) -> Any:
        """Put the message in the thread before any work starts."""
        from apps.ai.models import Message, MessageRole

        self._message = Message.objects.create(
            conversation=self._conversation,
            role=MessageRole.ASSISTANT,
            content_blocks=self.opening_blocks(),
            produced_by_run=self._run,
        )
        self._last_write = time.monotonic()
        return self._message

    @contextmanager
    def opened(self) -> Iterator['InPlaceMessage']:
        """Open, run the body, and guarantee a close. The body may
        close with a result itself; if it raises or does not, this
        closes with the failure line, because the one outcome worth
        ruling out is a message that reads "working" forever."""
        self.open()
        try:
            yield self
        except Exception:
            logger.exception('in-place message: body failed')
        finally:
            if not self._closed:
                self.close(None)

    def follow(
        self, events: Iterable[dict[str, Any]],
    ) -> dict[str, Any] | None:
        """Watch a run to its `done` event, showing each step on the
        way, and hand that event back — or None if the run died first.

        Never raises. A background job that dies leaves the person who
        asked looking at the opening line forever, which is the one
        outcome worth ruling out."""
        from services.developer.progress import StreamEnd

        try:
            # Held, so stopping at `done` closes the run now rather than
            # whenever the collector finds it: a late close removed a
            # live run's tree once.
            with StreamEnd.held(events):
                for event in events:
                    if event.get('kind') == 'done':
                        return event
                    self.progress(event)
        except Exception:
            logger.exception('in-place message: run failed')
        return None

    def progress(self, event: dict[str, Any]) -> None:
        """Show what the agent is doing, if it is worth showing."""
        self.say(self.describe(event))

    @classmethod
    def describe(cls, event: dict[str, Any]) -> str:
        return ProgressLine.describe(event)

    def opening_blocks(self) -> list[dict[str, Any]]:
        """What the message says before any work has happened. Text by
        default; a thread whose result is not text — a drawn view — puts
        the shape of that result here instead, so the reader sees what
        is coming rather than a sentence about it."""
        return [{'type': 'text', 'text': self.opening}]

    def say(self, line: str, *, force: bool = False) -> None:
        """Show one line under the opening, if it is new and enough
        time has passed since the last rewrite — or regardless of
        time, for a line that will not be repeated."""
        if not line or line == self._shown:
            return
        if not force and time.monotonic() - self._last_write < MIN_SECONDS_BETWEEN_UPDATES:
            return
        self._shown = line
        self._show(line)

    def _show(self, line: str) -> None:
        """The message with one line of progress under the opening.
        Text by default; a thread that opened as something else writes
        the line onto that instead — see `opening_blocks`."""
        self._rewrite(f'{self.opening}\n\n_{line}_')

    def close(self, text: str | None) -> bool:
        """Replace the whole thing with the result. Returns whether
        there was one."""
        self.close_with_blocks([{
            'type': 'text',
            'text': text.strip() if text and text.strip() else self.unavailable,
        }])
        return bool(text and text.strip())

    def close_with_blocks(self, blocks: list[dict[str, Any]]) -> None:
        """Replace the whole thing with the result, which may be more
        than text — a drawn view, say."""
        self._closed = True
        if not self._write(blocks):
            return
        # The history cache keys entries by row and only extends on
        # append, so a turn serialised while this message still read
        # "working" would replay that opening line forever. Bumped
        # once, at the end, and only once the row is committed: a
        # rebuild that races the write caches the old text under the
        # new generation and buys nothing.
        from apps.ai.framework.runner import SerializedEntryCache

        transaction.on_commit(
            lambda pk=self._conversation.pk: SerializedEntryCache.invalidate(pk),
        )

    def _rewrite(self, text: str) -> None:
        self._write([{'type': 'text', 'text': text}])

    def _write(self, blocks: list[dict[str, Any]]) -> bool:
        from apps.ai.services.message_push import broadcast_message_updated

        if self._message is None:
            return False
        self._message.content_blocks = blocks
        self._message.updated_at = timezone.now()
        self._message.save(update_fields=['content_blocks', 'updated_at'])
        self._last_write = time.monotonic()
        broadcast_message_updated(self._message)
        return True
