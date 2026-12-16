"""`SecretBox` — values encrypted at rest, with one key for the project.

Fernet: authenticated, so a value tampered with in the database fails to
open rather than opening to something else.
"""

from __future__ import annotations

import base64
import hashlib
from functools import cache

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings

__all__ = ['SecretBox', 'SecretBoxError']


class SecretBoxError(Exception):
    """A stored value could not be opened: a changed key, or tampering."""


class SecretBox:
    @classmethod
    @cache
    def default(cls) -> 'SecretBox':
        """The project's box, made once: building the cipher is not free."""
        return cls()

    def __init__(self, key: str | None = None) -> None:
        self._fernet = Fernet(key or self._configured_key())

    def seal(self, value: str) -> str:
        return self._fernet.encrypt(value.encode('utf-8')).decode('ascii')

    def open(self, sealed: str) -> str:
        try:
            return self._fernet.decrypt(sealed.encode('ascii')).decode('utf-8')
        except InvalidToken as exc:
            raise SecretBoxError('could not open a sealed value') from exc

    @staticmethod
    def _configured_key() -> bytes:
        configured = getattr(settings, 'FIELD_ENCRYPTION_KEY', '')
        if configured:
            return configured.encode('ascii')
        digest = hashlib.sha256(f'field-encryption:{settings.SECRET_KEY}'.encode('utf-8')).digest()
        return base64.urlsafe_b64encode(digest)
