"""`TunnelBackendLink` — a dev install's backend, reached down the CLI's websocket to the developer's machine."""

from __future__ import annotations

import base64
from typing import TYPE_CHECKING

from apps.studio_apps.models.enums.tunnel_target import TunnelTarget
from apps.studio_apps.proxying.app_server_answer import AppServerAnswer
from apps.studio_apps.proxying.app_server_too_large import AppServerTooLarge
from apps.studio_apps.proxying.app_server_unreached import AppServerUnreached
from apps.studio_apps.proxying.backend_link import BackendLink
from apps.studio_apps.proxying.backend_request import BackendRequest
from apps.studio_apps.tunnel.dev_lease import DevLease
from apps.studio_apps.tunnel.dev_tunnel import DevTunnel

if TYPE_CHECKING:
    from apps.studio_apps.models import AppBackend

__all__ = ['TunnelBackendLink']


class TunnelBackendLink(BackendLink):
    """The backend's endpoint is the channel of the CLI's connection. `target` says which side of the CLI answers:
    the local backend, or the `ui/` folder it serves screens from. A tunnel whose lease lapsed is not asked at all."""

    def __init__(self, target: str = TunnelTarget.SERVER) -> None:
        self._target = target

    def send(self, backend: AppBackend, request: BackendRequest) -> AppServerAnswer:
        if not DevLease().holds(backend):
            raise AppServerUnreached
        answer = DevTunnel().ask(
            backend.endpoint,
            {
                'to': self._target,
                'method': request.method,
                'path': request.path,
                'headers': request.headers,
                'body': base64.b64encode(request.body).decode(),
            },
            timeout=request.timeout,
        )
        body = base64.b64decode(answer.get('body') or '')
        if len(body) > self.MAX_BYTES:
            raise AppServerTooLarge
        return AppServerAnswer(
            status=int(answer.get('status') or 502),
            content_type=str(answer.get('content_type') or 'application/octet-stream'),
            body=body,
        )
