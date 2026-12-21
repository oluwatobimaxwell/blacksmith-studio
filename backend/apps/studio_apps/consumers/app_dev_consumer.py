"""`AppDevConsumer` — the connection `blacksmith-apps dev` keeps open to Studio, at `/ws/apps/dev/`."""

from __future__ import annotations

import asyncio
import contextlib
import time
import uuid
from typing import Any, ClassVar

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.services.app_dev_installs import AppDevInstalls
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.tunnel.dev_lease import DevLease
from apps.studio_apps.tunnel.dev_tunnel import DevTunnel
from apps.studio_apps.tunnel.tunnel_answer_parts import TunnelAnswerParts

__all__ = ['AppDevConsumer']


class AppDevConsumer(AsyncJsonWebsocketConsumer):
    """The CLI dials out, so nothing on the developer's machine is opened. Its first message is `hello`, with its key,
    the manifest, the app's file paths and its skills' text; Studio answers `ready`, or `refused` and closes. After
    that Studio sends `request`s, each with an id the CLI's `answer` gives back (a big one in `parts`), and the CLI
    says `changed` when it is back after a break, so open tabs reload. A newer connection of the same dev install
    takes over, and this one is closed. While open it renews its tunnel's lease. Requests whose askers stopped waiting
    are let go, and only so many wait at once: past that one is answered busy, not passed on. Screens' websockets to
    the dev server are relayed too, each by its id, and only so many at once."""

    REFUSED: ClassVar[int] = 4400
    REPLACED: ClassVar[int] = 4409
    MAX_WAITING: ClassVar[int] = 32
    MAX_SOCKETS: ClassVar[int] = 16
    BUSY: ClassVar[dict[str, Any]] = {'status': 503, 'content_type': 'text/plain', 'body': ''}

    installation_id: str = ''

    async def connect(self) -> None:
        #: Each request's id: where its answer goes, and when its asker stops waiting for it.
        self.waiting: dict[str, tuple[str, float]] = {}
        self.parts = TunnelAnswerParts()
        self.renewing: asyncio.Task | None = None
        #: Each relayed screen socket's id, and the channel of the frame's end of it.
        self.sockets: dict[str, str] = {}
        await self.accept()

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        if not isinstance(content, dict):
            return
        socket_id = str(content.get('id') or '')
        if content.get('type') == 'hello' and not self.installation_id:
            await self._hello(content)
        elif content.get('type') == 'answer' and self.installation_id:
            await self._answer(content)
        elif content.get('type') == 'changed' and self.installation_id:
            await database_sync_to_async(AppDevInstalls.screens_changed)(self.installation_id)
        elif content.get('type') == 'socket' and self.installation_id:
            await self._to_frame(socket_id, DevTunnel.FRAME_MESSAGE, data=str(content.get('data')))
        elif content.get('type') == 'socket-close' and self.installation_id:
            await self._to_frame(socket_id, DevTunnel.FRAME_CLOSED)
            self.sockets.pop(socket_id, None)

    async def _hello(self, content: dict[str, Any]) -> None:
        try:
            ready = await database_sync_to_async(self._connected)(content)
        except AppRefused as refusal:
            await self._refuse(str(refusal))
            return
        self.installation_id = ready['installation']
        self.renewing = asyncio.create_task(self._renew())
        await self.send_json(ready)

    async def _renew(self) -> None:
        while True:
            await asyncio.sleep(DevLease.RENEW_SECONDS)
            refusal = await database_sync_to_async(AppDevInstalls.renewed)(self.channel_name)
            if refusal:
                await self._refuse(refusal)
                return

    def _connected(self, content: dict[str, Any]) -> dict[str, Any]:
        key = DeveloperKeys().of(str(content.get('key') or ''))
        if key is None:
            raise AppRefused('This CLI is signed out. Run `blacksmith-apps login` again.')
        files = [path for path in content.get('files') or [] if isinstance(path, str)]
        skills = content.get('skills') if isinstance(content.get('skills'), dict) else {}
        connection = AppDevInstalls().connect(key, self.channel_name, content.get('manifest'), files, skills)
        if connection.replaced:
            DevTunnel().replace(connection.replaced)
        installation = connection.installation
        return {
            'type': 'ready',
            'installation': str(installation.pk),
            'app': installation.app.key,
            'workspace': installation.organization.name,
            'token': connection.token,
            'page': connection.page_url,
            'screens': connection.screens_url,
        }

    async def _answer(self, content: dict[str, Any]) -> None:
        request_id = str(content.get('id') or '')
        if request_id not in self.waiting:
            self.parts.forget(request_id)
            return
        answer = self.parts.joined(content)
        if answer is None:
            return
        answer_on, _ = self.waiting.pop(request_id)
        await self.channel_layer.send(answer_on, {**answer, 'type': DevTunnel.ANSWER})

    async def tunnel_request(self, event: dict[str, Any]) -> None:
        now = time.time()
        self.waiting = {key: entry for key, entry in self.waiting.items() if entry[1] > now}
        if len(self.waiting) >= self.MAX_WAITING:
            await self.channel_layer.send(event['answer_on'], {**self.BUSY, 'type': DevTunnel.ANSWER})
            return
        request_id = uuid.uuid4().hex
        self.waiting[request_id] = (event['answer_on'], event['expires_at'])
        await self.send_json({'type': 'request', 'id': request_id, **event['message']})

    async def tunnel_socket_open(self, event: dict[str, Any]) -> None:
        if not self.installation_id or len(self.sockets) >= self.MAX_SOCKETS:
            await self.channel_layer.send(event['reply_to'], {'type': DevTunnel.FRAME_CLOSED})
            return
        self.sockets[event['socket']] = event['reply_to']
        await self.send_json(
            {
                'type': 'socket-open',
                'id': event['socket'],
                'path': event['path'],
                'protocol': event['protocol'],
            }
        )

    async def tunnel_socket_send(self, event: dict[str, Any]) -> None:
        if event['socket'] in self.sockets:
            await self.send_json({'type': 'socket', 'id': event['socket'], 'data': event['data']})

    async def tunnel_socket_close(self, event: dict[str, Any]) -> None:
        if self.sockets.pop(event['socket'], None) is not None:
            await self.send_json({'type': 'socket-close', 'id': event['socket']})

    async def _to_frame(self, socket_id: str, kind: str, **fields: Any) -> None:
        frame = self.sockets.get(socket_id)
        if frame:
            await self.channel_layer.send(frame, {'type': kind, **fields})

    async def tunnel_replaced(self, event: dict[str, Any]) -> None:
        await self.send_json({'type': 'replaced'})
        await self.close(code=self.REPLACED)

    async def tunnel_revoked(self, event: dict[str, Any]) -> None:
        await self._refuse(event['detail'])

    async def _refuse(self, detail: str) -> None:
        await self.send_json({'type': 'refused', 'detail': detail})
        await self.close(code=self.REFUSED)

    async def disconnect(self, code: int) -> None:
        for frame in self.sockets.values():
            await self.channel_layer.send(frame, {'type': DevTunnel.FRAME_CLOSED})
        if self.renewing:
            self.renewing.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self.renewing
        if self.installation_id:
            await database_sync_to_async(AppDevInstalls.disconnected)(self.channel_name)
