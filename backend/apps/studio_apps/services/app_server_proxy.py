"""`AppServerProxy` — a screen's call to its app's backend, made by Studio for it."""

from __future__ import annotations

from typing import ClassVar

from apps.studio_apps.models import AppBackend
from apps.studio_apps.proxying import AppServerAnswer, BackendLinks, BackendRequest, CallSignature
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppServerProxy']


class AppServerProxy:
    """The backend is told who it acts for and gets the person's token to call Studio's API as them
    (`X-Studio-Token`); it is never reached from a browser. A slow backend holds no Studio worker past the timeout."""

    TIMEOUT_SECONDS: ClassVar[int] = 30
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
        return BackendLinks.of(backend).send(
            backend,
            BackendRequest(
                method=method,
                path=path + (f'?{query}' if query else ''),
                timeout=self.TIMEOUT_SECONDS,
                headers={
                    **{name: headers[name] for name in self.PASSED if headers.get(name)},
                    CallSignature.TOKEN_HEADER: caller.token,
                    CallSignature.PROJECT_HEADER: str(caller.project.pk),
                    CallSignature.PERSON_HEADER: str(caller.user.pk),
                },
                body=body,
            ),
        )
