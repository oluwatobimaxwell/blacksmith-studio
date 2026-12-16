"""The application WebSocket — one connection, many subscriptions.

Replaces `/ws/sprints/<id>/` and `/ws/ai/inbox/`, which meant a reader
on a project page held two sockets, and three once a task page opened a
third to a URL the layout already had. Those endpoints still run; this
one exists alongside them until the client moves.

Two things travel over it, and they are not the same shape:

  - **actions** — a client asks for something and gets a reply
    correlated by `request_id`. Request/response, not pub/sub.
  - **events** — the server pushes, unprompted, to whatever the client
    has subscribed to. Fan-out, no correlation.

Subscribing is itself an action, which is what lets one socket serve a
reader who cares about three projects and their inbox without the
server guessing which.
"""

from __future__ import annotations

import logging

from djangochannelsrestframework.consumers import AsyncAPIConsumer
from djangochannelsrestframework.decorators import action

from apps.ai.consumers.auth import authenticate_from_scope

from apps.realtime.subscriptions import SUBSCRIPTIONS

logger = logging.getLogger('apps.realtime')

CLOSE_UNAUTHENTICATED = 4401


class AppConsumer(AsyncAPIConsumer):
    """Every non-voice realtime surface, behind one URL."""

    async def connect(self) -> None:
        user = await authenticate_from_scope(self.scope)
        if user is None:
            await self.close(code=CLOSE_UNAUTHENTICATED)
            return
        # DCRF's permission classes read `scope['user']`; the existing
        # helper is query-string JWT, so seat it here rather than
        # teaching every action to re-authenticate.
        self.scope['user'] = user
        self._joined: dict[str, str] = {}
        await self.accept()
        await self.send_json({'type': 'ready'})

    async def disconnect(self, code: int) -> None:
        for group in getattr(self, '_joined', {}).values():
            try:
                await self.channel_layer.group_discard(group, self.channel_name)
            except Exception:
                logger.exception('group_discard failed for %s', group)

    @action()
    async def subscribe(self, stream: str = '', id: str = '', **kwargs):
        """Start receiving one stream's events.

        Idempotent: subscribing twice is the same as once, because a
        reconnecting client re-sends its whole subscription set and
        should not have to know what it already had.
        """
        subscription = SUBSCRIPTIONS.get(stream)
        if subscription is None:
            return {'detail': f'unknown stream {stream!r}'}, 400
        if not await subscription.allows(self.scope['user'], id):
            # Same answer for "no such thing" and "not yours" — which of
            # the two it is, is not the caller's to learn.
            return {'detail': 'not found'}, 404

        group = subscription.group(id)
        await self.channel_layer.group_add(group, self.channel_name)
        self._joined[self._key(stream, id)] = group
        return {'stream': stream, 'id': id}, 200

    @action()
    async def unsubscribe(self, stream: str = '', id: str = '', **kwargs):
        """Stop receiving one stream's events.

        No permission check: leaving something you are not in is a
        no-op, and refusing it would only tell a caller what they had.
        """
        group = self._joined.pop(self._key(stream, id), None)
        if group is not None:
            await self.channel_layer.group_discard(group, self.channel_name)
        return {'stream': stream, 'id': id}, 200

    async def realtime_event(self, message: dict) -> None:
        """Forward any registered event to the client.

        One handler for every event type — see `apps.realtime.events`
        for why routing on an event's own name is what made an
        unregistered one fatal.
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

    @staticmethod
    def _key(stream: str, id: str) -> str:
        return f'{stream}:{id}'
