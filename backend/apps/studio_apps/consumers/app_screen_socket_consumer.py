"""`AppScreenSocketConsumer` — a dev install's screen keeping a websocket to its dev server, at
`<origin label>.<apps domain>/<version>/__vite_hmr`."""

from __future__ import annotations

import uuid
from typing import Any, ClassVar

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer

from apps.studio_apps.services.dev_screen_sockets import DevScreenSockets
from apps.studio_apps.tunnel.dev_tunnel import DevTunnel

__all__ = ['AppScreenSocketConsumer']


class AppScreenSocketConsumer(AsyncWebsocketConsumer):
    """Vite's live updates, relayed: the frame's socket is opened on the CLI's side through its connection to Studio,
    which connects to the dev server running there, and each message passes along as it is, both ways. Only a running
    dev install's origin has one; any other is closed at once."""

    #: The subprotocols Vite's client asks for, which it needs answered: its updates, and the check it makes before
    #: reloading once the server is back.
    SUBPROTOCOLS: ClassVar[tuple[str, ...]] = ('vite-hmr', 'vite-ping')

    tunnel: str = ''
    socket_id: str = ''

    async def connect(self) -> None:
        headers = dict(self.scope.get('headers') or [])
        host = headers.get(b'host', b'').decode()
        version = self.scope['url_route']['kwargs']['version']
        self.tunnel = await database_sync_to_async(DevScreenSockets().channel_of)(host, version)
        if not self.tunnel:
            await self.close()
            return
        self.socket_id = uuid.uuid4().hex
        offered = self.scope.get('subprotocols') or []
        chosen = next((name for name in self.SUBPROTOCOLS if name in offered), None)
        await self.accept(subprotocol=chosen)
        # As the frame asked, under `ui/` as the CLI's dev server names the screens' files.
        path = 'ui/' + self.scope['path'].lstrip('/').removeprefix(f'{version}/')
        query = self.scope.get('query_string', b'').decode()
        await self.channel_layer.send(
            self.tunnel,
            {
                'type': DevTunnel.SOCKET_OPEN,
                'socket': self.socket_id,
                'reply_to': self.channel_name,
                'path': f'{path}?{query}' if query else path,
                'protocol': chosen or self.SUBPROTOCOLS[0],
            },
        )

    async def receive(self, text_data: str | None = None, bytes_data: bytes | None = None) -> None:
        if text_data is not None and self.tunnel:
            await self.channel_layer.send(
                self.tunnel, {'type': DevTunnel.SOCKET_SEND, 'socket': self.socket_id, 'data': text_data}
            )

    async def screen_socket_message(self, event: dict[str, Any]) -> None:
        await self.send(text_data=event['data'])

    async def screen_socket_closed(self, event: dict[str, Any]) -> None:
        self.tunnel = ''
        await self.close()

    async def disconnect(self, code: int) -> None:
        if self.tunnel:
            await self.channel_layer.send(self.tunnel, {'type': DevTunnel.SOCKET_CLOSE, 'socket': self.socket_id})
