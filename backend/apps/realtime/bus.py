"""The one way an event reaches a subscriber.

Replaces six byte-identical `_publish` functions, each of which had
independently arrived at the same fire-and-forget `create_task` with no
strong reference to the task and a bare `except Exception` around the
send. Consolidating them is not tidiness for its own sake: it means the
next time that logic needs to change — a retry, a metric, a dead-letter
log — there is one place to change it.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction

from apps.realtime.events import RealtimeEvent

logger = logging.getLogger('apps.realtime')

#: The single channel-layer routing key. Every event travels under it,
#: so a consumer needs one handler rather than one per event type —
#: which is precisely what made an unregistered type fatal before.
MESSAGE_TYPE = 'realtime.event'


class RealtimeBus:
    """Publishes `RealtimeEvent`s onto the channel layer."""

    @classmethod
    def publish(cls, event: RealtimeEvent) -> None:
        """Send after the current transaction commits.

        The default, because a subscriber that refetches on the signal
        must find the change already in the database. Callers outside a
        transaction get the same behaviour — Django runs the hook
        immediately when there is no atomic block.
        """
        transaction.on_commit(lambda: cls.publish_now(event))

    @classmethod
    def publish_now(cls, event: RealtimeEvent) -> None:
        """Send without waiting for a commit.

        For callers with nothing to wait on — a Celery task that has
        already committed, or a teardown path running outside a
        request. Prefer `publish`.
        """
        channel_layer = get_channel_layer()
        if channel_layer is None:
            logger.warning(
                'no channel layer configured; dropped %s', event.type,
            )
            return

        message: dict[str, Any] = {
            'type': MESSAGE_TYPE,
            'event': event.frame(),
        }
        cls._send(channel_layer, event.group, message, event.type)

    @staticmethod
    def _send(channel_layer, group: str, message: dict, event_type: str) -> None:
        try:
            running = asyncio.get_running_loop()
        except RuntimeError:
            running = None

        try:
            if running is None:
                async_to_sync(channel_layer.group_send)(group, message)
                return
            # Inside a running loop (a consumer, or an async view) the
            # send has to be scheduled. The reference is held until it
            # finishes: a bare `create_task` can be collected mid-send,
            # which is how the previous copies lost messages silently.
            task = running.create_task(channel_layer.group_send(group, message))
            _PENDING.add(task)
            task.add_done_callback(_PENDING.discard)
        except Exception:
            logger.exception(
                'failed to publish %s to %s', event_type, group,
            )


#: Strong references to in-flight sends, so the event loop cannot
#: collect one before it lands.
_PENDING: set[asyncio.Task] = set()
