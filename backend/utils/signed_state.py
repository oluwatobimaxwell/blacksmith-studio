"""`SignedState`: the `state` a round trip to another site carries, so the
answer that comes back can be told from a forged one."""

from __future__ import annotations

import secrets

from django.core.signing import TimestampSigner

__all__ = ['SignedState']


class SignedState:
    def __init__(self, salt: str, max_age_seconds: int) -> None:
        self._signer = TimestampSigner(salt=salt)
        self._max_age = max_age_seconds

    def issue(self) -> str:
        return self._signer.sign(secrets.token_urlsafe(16))

    def check(self, state: str) -> None:
        """Raises `SignatureExpired` past its age, `BadSignature` when not ours."""
        self._signer.unsign(state, max_age=self._max_age)
