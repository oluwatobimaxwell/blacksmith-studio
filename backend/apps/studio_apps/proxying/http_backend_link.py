"""`HttpBackendLink` — a hosted backend, reached over HTTP on the apps' network."""

from __future__ import annotations

from typing import TYPE_CHECKING

import requests

from apps.studio_apps.proxying.app_server_answer import AppServerAnswer
from apps.studio_apps.proxying.app_server_too_large import AppServerTooLarge
from apps.studio_apps.proxying.app_server_unreached import AppServerUnreached
from apps.studio_apps.proxying.backend_link import BackendLink
from apps.studio_apps.proxying.backend_request import BackendRequest
from apps.studio_apps.proxying.call_signature import CallSignature
from apps.studio_apps.proxying.sandbox_session import SandboxSession

if TYPE_CHECKING:
    from apps.studio_apps.models import AppBackend

__all__ = ['HttpBackendLink']


class HttpBackendLink(BackendLink):
    """Every call is signed with the backend's own key, which the backend checks before anything else."""

    def send(self, backend: AppBackend, request: BackendRequest) -> AppServerAnswer:
        try:
            with SandboxSession().request(
                request.method,
                backend.url(request.path),
                data=request.body or None,
                headers=CallSignature.headers(backend.call_key, request),
                timeout=request.timeout,
                stream=True,
                allow_redirects=False,
            ) as answer:
                return AppServerAnswer(
                    status=answer.status_code,
                    content_type=answer.headers.get('Content-Type', 'application/octet-stream'),
                    body=self._read(answer),
                )
        except requests.RequestException as exc:
            raise AppServerUnreached from exc

    def _read(self, answer: requests.Response) -> bytes:
        read = bytearray()
        for chunk in answer.iter_content(64 * 1024):
            read.extend(chunk)
            if len(read) > self.MAX_BYTES:
                raise AppServerTooLarge
        return bytes(read)
