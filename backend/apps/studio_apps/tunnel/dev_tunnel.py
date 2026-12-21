"""`DevTunnel` — Studio asking a dev install's CLI something, down its websocket, and waiting for the answer."""

from __future__ import annotations

import asyncio
import time
from typing import Any, ClassVar

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from apps.studio_apps.proxying.app_server_unreached import AppServerUnreached

__all__ = ['DevTunnel']


class DevTunnel:
    """The CLI's connection listens on its own channel, which its backend keeps as its endpoint. A request goes to that
    channel with a channel of its own to answer on, and when its asker stops waiting; the connection passes it to the
    CLI and the CLI's answer back.
    Works from a request or a worker, as both reach the channel layer."""

    REQUEST: ClassVar[str] = 'tunnel.request'
    ANSWER: ClassVar[str] = 'tunnel.answer'
    REPLACED: ClassVar[str] = 'tunnel.replaced'
    REVOKED: ClassVar[str] = 'tunnel.revoked'
    #: A screen's websocket to the CLI's dev server, relayed through the CLI's connection: a frame opens one, either
    #: side sends on it, either closes it. The CLI's side goes to the frame's own channel.
    SOCKET_OPEN: ClassVar[str] = 'tunnel.socket_open'
    SOCKET_SEND: ClassVar[str] = 'tunnel.socket_send'
    SOCKET_CLOSE: ClassVar[str] = 'tunnel.socket_close'
    FRAME_MESSAGE: ClassVar[str] = 'screen_socket.message'
    FRAME_CLOSED: ClassVar[str] = 'screen_socket.closed'

    def ask(self, channel: str, message: dict[str, Any], *, timeout: int) -> dict[str, Any]:
        """The CLI's answer; `AppServerUnreached` when none comes in time."""
        if not channel:
            raise AppServerUnreached
        return async_to_sync(self._ask)(channel, message, timeout)

    async def _ask(self, channel: str, message: dict[str, Any], timeout: int) -> dict[str, Any]:
        layer = get_channel_layer()
        if layer is None:
            raise AppServerUnreached
        answer_on = await layer.new_channel()
        await layer.send(
            channel,
            {'type': self.REQUEST, 'answer_on': answer_on, 'message': message, 'expires_at': time.time() + timeout},
        )
        try:
            return await asyncio.wait_for(layer.receive(answer_on), timeout)
        except asyncio.TimeoutError as exc:
            raise AppServerUnreached from exc

    def replace(self, channel: str) -> None:
        """Tells an older connection of the same dev install that a newer one took over, so it closes."""
        self._send(channel, {'type': self.REPLACED})

    def revoke(self, channel: str, detail: str) -> None:
        """Tells a connection it may no longer serve its dev install, so it closes and its CLI stops for good."""
        self._send(channel, {'type': self.REVOKED, 'detail': detail})

    @staticmethod
    def _send(channel: str, event: dict[str, Any]) -> None:
        layer = get_channel_layer()
        if layer is not None and channel:
            async_to_sync(layer.send)(channel, event)
