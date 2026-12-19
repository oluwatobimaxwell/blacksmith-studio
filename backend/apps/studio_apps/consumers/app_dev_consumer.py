"""`AppDevConsumer` — the connection `blacksmith-apps dev` keeps open to Studio, at `/ws/apps/dev/`."""

from __future__ import annotations

import uuid
from typing import Any, ClassVar

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.services.app_dev_installs import AppDevInstalls
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.tunnel.dev_tunnel import DevTunnel

__all__ = ['AppDevConsumer']


class AppDevConsumer(AsyncJsonWebsocketConsumer):
    """The CLI dials out, so nothing on the developer's machine is opened. Its first message is `hello`, with its key,
    the manifest, the app's file paths and its skills' text; Studio answers `ready`, or `refused` and closes. After
    that Studio sends `request`s, each with an id the CLI's `answer` gives back. A newer connection of the same dev
    install takes over, and this one is closed."""

    REFUSED: ClassVar[int] = 4400
    REPLACED: ClassVar[int] = 4409

    installation_id: str = ''

    async def connect(self) -> None:
        self.waiting: dict[str, str] = {}
        await self.accept()

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        if not isinstance(content, dict):
            return
        if content.get('type') == 'hello' and not self.installation_id:
            await self._hello(content)
        elif content.get('type') == 'answer' and self.installation_id:
            await self._answer(content)

    async def _hello(self, content: dict[str, Any]) -> None:
        try:
            ready = await database_sync_to_async(self._connected)(content)
        except AppRefused as refusal:
            await self.send_json({'type': 'refused', 'detail': str(refusal)})
            await self.close(code=self.REFUSED)
            return
        self.installation_id = ready['installation']
        await self.send_json(ready)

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
        }

    async def _answer(self, content: dict[str, Any]) -> None:
        answer_on = self.waiting.pop(str(content.get('id') or ''), '')
        if answer_on:
            await self.channel_layer.send(answer_on, {**content, 'type': DevTunnel.ANSWER})

    async def tunnel_request(self, event: dict[str, Any]) -> None:
        request_id = uuid.uuid4().hex
        self.waiting[request_id] = event['answer_on']
        await self.send_json({'type': 'request', 'id': request_id, **event['message']})

    async def tunnel_replaced(self, event: dict[str, Any]) -> None:
        await self.send_json({'type': 'replaced'})
        await self.close(code=self.REPLACED)

    async def disconnect(self, code: int) -> None:
        if self.installation_id:
            await database_sync_to_async(AppDevInstalls.disconnected)(self.channel_name)
