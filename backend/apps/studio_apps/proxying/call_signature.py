"""`CallSignature` — how Studio signs a call to an app's backend, as the SDK's `CallSignature` checks it."""

from __future__ import annotations

import hashlib
import hmac
import time
from typing import ClassVar

from apps.studio_apps.proxying.backend_request import BackendRequest

__all__ = ['CallSignature']


class CallSignature:
    """HMAC-SHA256 over the call's time, method, path with its query, the body's hash and who it is for, one per line,
    with the backend's own key. The backend refuses a call without it, or more than five minutes off its time."""

    TOKEN_HEADER: ClassVar[str] = 'X-Studio-Token'
    PROJECT_HEADER: ClassVar[str] = 'X-Studio-Project'
    PERSON_HEADER: ClassVar[str] = 'X-Studio-Person'
    TIME_HEADER: ClassVar[str] = 'X-Studio-Time'
    SIGNATURE_HEADER: ClassVar[str] = 'X-Studio-Signature'

    @staticmethod
    def sign(key: str, *, at: str, method: str, path: str, body: bytes, token: str, project: str, person: str) -> str:
        lines = [at, method.upper(), path, hashlib.sha256(body).hexdigest(), token, project, person]
        return hmac.new(key.encode(), '\n'.join(lines).encode(), hashlib.sha256).hexdigest()

    @classmethod
    def headers(cls, key: str, request: BackendRequest, *, now: float | None = None) -> dict[str, str]:
        """The request's headers with its signature added, signed as sent: its path from the root."""
        at = str(int(time.time() if now is None else now))
        signature = cls.sign(
            key,
            at=at,
            method=request.method,
            path=f'/{request.path.lstrip("/")}',
            body=request.body,
            token=request.headers.get(cls.TOKEN_HEADER, ''),
            project=request.headers.get(cls.PROJECT_HEADER, ''),
            person=request.headers.get(cls.PERSON_HEADER, ''),
        )
        return {**request.headers, cls.TIME_HEADER: at, cls.SIGNATURE_HEADER: signature}
