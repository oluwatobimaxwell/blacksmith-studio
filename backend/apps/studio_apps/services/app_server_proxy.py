"""`AppServerProxy` — a screen's call to its app's hosted backend, made by Studio for it."""

from __future__ import annotations

from typing import ClassVar

import requests

from apps.studio_apps.models import AppBackend
from apps.studio_apps.proxying import AppServerAnswer, AppServerTooLarge
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppServerProxy']


class AppServerProxy:
    """The backend is told who it acts for and gets the person's token to call Studio's API as them
    (`X-Studio-Token`); it is never reached from a browser. Answers are cut off past a size and a time, so a slow or
    talkative backend holds no Studio worker for long."""

    TIMEOUT_SECONDS: ClassVar[int] = 30
    MAX_BYTES: ClassVar[int] = 5 * 1024 * 1024
    #: What of the screen's request is passed on.
    PASSED: ClassVar[tuple[str, ...]] = ('Content-Type', 'Accept')

    def forward(
        self,
        backend: AppBackend,
        caller: AppCaller,
        *,
        method: str,
        path: str,
        query: str,
        headers: dict[str, str],
        body: bytes,
    ) -> AppServerAnswer:
        url = f'{backend.endpoint.rstrip("/")}/{path}' + (f'?{query}' if query else '')
        session = requests.Session()
        # On the sandbox network, never through a proxy the host may name.
        session.trust_env = False
        with session.request(
            method,
            url,
            data=body or None,
            headers={
                **{name: headers[name] for name in self.PASSED if headers.get(name)},
                'X-Studio-Token': caller.token,
                'X-Studio-Project': str(caller.project.pk),
                'X-Studio-Person': str(caller.user.pk),
            },
            timeout=self.TIMEOUT_SECONDS,
            stream=True,
            allow_redirects=False,
        ) as answer:
            return AppServerAnswer(
                status=answer.status_code,
                content_type=answer.headers.get('Content-Type', 'application/octet-stream'),
                body=self._read(answer),
            )

    def _read(self, answer: requests.Response) -> bytes:
        read = bytearray()
        for chunk in answer.iter_content(64 * 1024):
            read.extend(chunk)
            if len(read) > self.MAX_BYTES:
                raise AppServerTooLarge
        return bytes(read)
