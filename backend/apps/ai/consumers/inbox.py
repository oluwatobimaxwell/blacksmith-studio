"""Per-user inbox WebSocket.

A client connects to `/ws/ai/inbox/?token=<JWT>` and joins only their
own inbox group. `apps.ai.services.message_push` fans a `message.new` event
to each recipient's group when a conversational message lands, so open
threads refresh and unread badges flip without waiting for the poll.

Auth mirrors the voice-call / sprint consumers: a JWT in the query
string resolves to a `CustomUser`; there's no per-resource check because
a user only ever joins their own group.
"""

from __future__ import annotations

import logging

from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.ai.consumers.auth import authenticate_from_scope
from apps.realtime.streams import Stream

logger = logging.getLogger('apps.ai.realtime')


class InboxConsumer(AsyncJsonWebsocketConsumer):
    group_name: str = ''

    async def connect(self) -> None:
        user = await authenticate_from_scope(self.scope)
        if user is None:
            await self.close(code=4401)
            return
        self.group_name = Stream.INBOX.group(user.id)
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({'type': 'ready'})

    async def disconnect(self, code: int) -> None:
        if self.group_name:
            try:
                await self.channel_layer.group_discard(
                    self.group_name, self.channel_name,
                )
            except Exception:
                logger.exception('group_discard failed for %s', self.group_name)

    async def realtime_event(self, message: dict) -> None:
        """Forward any registered event to the client.

        One handler, not one per type — see `apps.realtime.events` for
        why routing on the event's own name is what made an
        unregistered type fatal.
        """
        await self.send_json(message['event'])

    async def dispatch(self, message: dict) -> None:
        """Drop a group message nobody here handles rather than let
        Channels raise and take the socket down with it."""
        try:
            await super().dispatch(message)
        except ValueError:
            logger.warning(
                'no handler on %s for group message type %r',
                type(self).__name__, message.get('type'),
            )
