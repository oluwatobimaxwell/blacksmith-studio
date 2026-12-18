"""`AppTokenSigner` — writing and reading the short-lived, signed tokens apps call Studio with."""

from __future__ import annotations

from dataclasses import asdict
from datetime import datetime, timedelta
from typing import ClassVar

from django.core import signing
from django.utils import timezone

from apps.studio_apps.tokens.app_token import AppToken

__all__ = ['AppTokenSigner']


class AppTokenSigner:
    """Signed, not stored: a token is good for an hour and can't be changed without the signature failing. What it
    names is checked again on every call, so suspending the app or a person leaving stops it at once."""

    SALT: ClassVar[str] = 'studio_apps.app_token'
    LIFETIME: ClassVar[timedelta] = timedelta(hours=1)

    def issue(self, token: AppToken) -> tuple[str, datetime]:
        return signing.dumps(asdict(token), salt=self.SALT, compress=True), timezone.now() + self.LIFETIME

    def read(self, text: str) -> AppToken | None:
        """The token, or none when it is not ours, has been changed, or is past its hour."""
        try:
            return AppToken(**signing.loads(text, salt=self.SALT, max_age=self.LIFETIME))
        except (signing.BadSignature, TypeError):
            return None
