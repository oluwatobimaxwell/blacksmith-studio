from __future__ import annotations

import asyncio
import logging
from typing import Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction

from apps.realtime_v2.audience import Audience
from apps.realtime_v2.channel import Channel
from apps.realtime_v2.utils import EventType, JsonSafe

logger = logging.getLogger('apps.realtime_v2')

MESSAGE_TYPE = 'channel.message'


class ChannelPublisher:
    """Sends a message to everyone joined to a channel.

    Never raises: a realtime failure is logged, and must not fail the
    write that triggered it.
    """

    @classmethod
    def publish(cls, channel: Channel, event: EventType, data: Any = None, *, audience: 'Audience | None' = None) -> None:
        """From sync code. Waits for the current transaction to commit,
        so what the message says is already in the database. `audience`
        narrows who on the channel receives it; everyone without one."""
        transaction.on_commit(lambda: cls._send_now(channel, event, data, audience))

    @classmethod
    async def apublish(
        cls,
        channel: Channel,
        event: EventType,
        data: Any = None,
        sender: int | None = None,
        audience: 'Audience | None' = None,
    ) -> None:
        """From async code. Sends immediately."""
        layer = get_channel_layer()
        if layer is None:
            logger.warning('no channel layer; dropped %s on %s', event, channel.name)
            return
        try:
            await layer.group_send(channel.group, {
                'type': MESSAGE_TYPE,
                'frame': cls.frame(channel, event, data, sender),
                **(audience.as_message() if audience else {}),
            })
        except Exception:
            logger.exception('failed to publish %s on %s', event, channel.name)

    @classmethod
    def _send_now(cls, channel: Channel, event: EventType, data: Any, audience: 'Audience | None' = None) -> None:
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            async_to_sync(cls.apublish)(channel, event, data, audience=audience)
            return
        # Sync code on a thread with a running loop cannot block on it;
        # the send is scheduled instead, and held until it lands.
        task = loop.create_task(cls.apublish(channel, event, data, audience=audience))
        _PENDING.add(task)
        task.add_done_callback(_PENDING.discard)

    @staticmethod
    def frame(channel: Channel, event: EventType, data: Any, sender: int | None) -> dict:
        return {
            'type': 'message',
            'channel': channel.name,
            'event': event,
            'data': JsonSafe.of(data),
            'sender': sender,
        }


_PENDING: set[asyncio.Task] = set()
