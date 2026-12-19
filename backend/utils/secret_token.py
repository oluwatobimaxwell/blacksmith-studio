"""`SecretToken` — a token handed out once, of which only a hash is kept."""

from __future__ import annotations

import hashlib
import hmac
import secrets

__all__ = ['SecretToken']


class SecretToken:
    @classmethod
    def mint(cls) -> tuple[str, str]:
        """A new token, and the hash that is all a table keeps of it."""
        token = secrets.token_urlsafe(32)
        return token, cls.hash(token)

    @staticmethod
    def hash(token: str) -> str:
        return hashlib.sha256(token.encode()).hexdigest()

    @classmethod
    def matches(cls, kept_hash: str, token: str) -> bool:
        """Whether a token is the one this hash was kept of, compared in constant time."""
        return bool(kept_hash) and hmac.compare_digest(kept_hash, cls.hash(token))
