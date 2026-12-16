"""`ContainerTerminalConsumer` — the browser's end of a terminal in a running container, at
`/ws/deployments/<project>/deployments/<deployment>/terminal/?container=…&cols=…&rows=…&token=…`."""

from __future__ import annotations

import logging
from typing import Any
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework.exceptions import APIException

from apps.ai.consumers.auth import authenticate_from_scope
from apps.previews.services import PreviewError

from apps.deployments.services import ContainerTerminals

__all__ = ['ContainerTerminalConsumer']

logger = logging.getLogger(__name__)

CLOSE_UNAUTHENTICATED = 4401
CLOSE_REFUSED = 4403
#: What the runner says, as the browser hears it.
TO_BROWSER = {'terminal_ready': 'ready', 'terminal_output': 'output', 'terminal_exit': 'exit'}


class ContainerTerminalConsumer(AsyncJsonWebsocketConsumer):
    """Accepted before the terminal is opened, so a refusal reaches the person as a sentence rather than a bare close."""

    terminal_id: str = ''

    async def connect(self) -> None:
        user = await authenticate_from_scope(self.scope)
        if user is None:
            await self.close(code=CLOSE_UNAUTHENTICATED)
            return
        await self.accept()
        query = {key: values[0] for key, values in parse_qs(self.scope['query_string'].decode()).items()}
        route = self.scope['url_route']['kwargs']
        try:
            session = await database_sync_to_async(ContainerTerminals().open)(
                user=user, project_id=str(route['project_id']), deployment_id=str(route['deployment_id']),
                container=query.get('container', ''), cols=query.get('cols', ''), rows=query.get('rows', ''),
            )
        except (PreviewError, APIException) as refused:
            await self.send_json({'type': 'error', 'message': str(getattr(refused, 'detail', refused))})
            await self.close(code=CLOSE_REFUSED)
            return
        self.terminal_id = str(session.pk)
        await self.channel_layer.group_add(ContainerTerminals.group(self.terminal_id), self.channel_name)

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        if self.terminal_id and isinstance(content, dict):
            await database_sync_to_async(ContainerTerminals().send)(self.terminal_id, content)

    async def disconnect(self, code: int) -> None:
        if not self.terminal_id:
            return
        await self.channel_layer.group_discard(ContainerTerminals.group(self.terminal_id), self.channel_name)
        await database_sync_to_async(ContainerTerminals().close)(self.terminal_id)

    async def terminal_event(self, event: dict) -> None:
        message = event['event']
        kind = TO_BROWSER.get(message.get('type'))
        if kind == 'output':
            await self.send_json({'type': 'output', 'data': message.get('data') or ''})
        elif kind == 'ready':
            await self.send_json({'type': 'ready'})
        elif kind == 'exit':
            await self.send_json({'type': 'exit', 'code': message.get('code'), 'error': message.get('error') or ''})
            await self.close()

