from __future__ import annotations

import asyncio
import logging

from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.ai.consumers.auth import authenticate_from_scope

from apps.realtime_v2.audience import Audience
from apps.realtime_v2.channel import Channel
from apps.realtime_v2.policies import POLICIES
from apps.realtime_v2.presence import Presence
from apps.realtime_v2.publisher import ChannelPublisher
from apps.realtime_v2.utils import ChannelKind, EventType

logger = logging.getLogger('apps.realtime_v2')

CLOSE_UNAUTHENTICATED = 4401


class ChannelConsumer(AsyncJsonWebsocketConsumer):
    """One socket; the client joins, leaves and sends to channels.

    Client → server: `{"type": "join"|"leave"|"send", "channel": "...",
    "event": "<EventType>", "data": ..., "ref": "..."}`, and `{"type": "here"}`
    from a visible tab in use (`Presence`). Every request is answered with
    `ok` or `error` carrying the same `ref`.

    Every socket starts joined to its own `user:<id>` channel, so the
    server can always reach a signed-in user.
    """

    async def connect(self) -> None:
        self.user = await authenticate_from_scope(self.scope)
        if self.user is None:
            await self.close(code=CLOSE_UNAUTHENTICATED)
            return
        self.joined: dict[str, Channel] = {}
        #: What runs while this socket stays on a channel whose policy watches, by channel.
        self.watching: dict[str, asyncio.Task] = {}
        await self.accept()
        own = Channel(ChannelKind.USER, str(self.user.id))
        await self.channel_layer.group_add(own.group, self.channel_name)
        self.joined[own.name] = own
        await self.send_json({'type': 'ready', 'channels': [own.name]})

    async def disconnect(self, code: int) -> None:
        for task in getattr(self, 'watching', {}).values():
            task.cancel()
        for channel in getattr(self, 'joined', {}).values():
            try:
                await self.channel_layer.group_discard(channel.group, self.channel_name)
            except Exception:
                logger.exception('group_discard failed for %s', channel.group)

    async def receive_json(self, content, **kwargs) -> None:
        if not isinstance(content, dict):
            await self._reply(None, error='unknown type')
            return
        ref = content.get('ref')
        if content.get('type') == 'here':
            await Presence.ahere(self.user.id)
            await self._reply(ref)
            return
        handler = {
            'join': self._join,
            'leave': self._leave,
            'send': self._send,
        }.get(content.get('type'))
        if handler is None:
            await self._reply(ref, error='unknown type')
            return
        channel = Channel.parse(content.get('channel'))
        if channel is None:
            await self._reply(ref, error='invalid channel')
            return
        await handler(ref, channel, content)

    async def _join(self, ref, channel: Channel, content: dict) -> None:
        # "Not allowed" and "no such channel" answer alike.
        if not await POLICIES[channel.kind].allows(self.user, channel.key):
            await self._reply(ref, channel, error='not found')
            return
        await self.channel_layer.group_add(channel.group, self.channel_name)
        self.joined[channel.name] = channel
        policy = POLICIES[channel.kind]
        if policy.while_joined is not None and channel.name not in self.watching:
            self.watching[channel.name] = asyncio.create_task(self._watch(policy, channel))
        await self._reply(ref, channel)

    async def _leave(self, ref, channel: Channel, content: dict) -> None:
        if self.joined.pop(channel.name, None) is not None:
            await self.channel_layer.group_discard(channel.group, self.channel_name)
        task = self.watching.pop(channel.name, None)
        if task is not None:
            task.cancel()
        await self._reply(ref, channel)

    async def _send(self, ref, channel: Channel, content: dict) -> None:
        event = content.get('event')
        if not POLICIES[channel.kind].allows_send:
            await self._reply(ref, channel, error='sending not allowed')
            return
        if channel.name not in self.joined:
            await self._reply(ref, channel, error='not joined')
            return
        if event not in EventType:
            await self._reply(ref, channel, error='invalid event')
            return
        await ChannelPublisher.apublish(
            channel, EventType(event), content.get('data'), sender=self.user.id,
        )
        await self._reply(ref, channel)

    @staticmethod
    async def _watch(policy, channel: Channel) -> None:
        try:
            await policy.while_joined(channel.key)
        except Exception:
            logger.exception('watching %s failed', channel.name)

    async def channel_message(self, message: dict) -> None:
        if Audience.admits(message, self.user.id):
            await self.send_json(message['frame'])

    async def _reply(self, ref, channel: Channel | None = None, error: str | None = None) -> None:
        frame = {'type': 'error' if error else 'ok', 'ref': ref}
        if channel is not None:
            frame['channel'] = channel.name
        if error:
            frame['detail'] = error
        await self.send_json(frame)
