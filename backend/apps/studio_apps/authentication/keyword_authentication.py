"""`KeywordAuthentication` — a credential sent as `Authorization: <Keyword> <credential>`."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.authentication import BaseAuthentication, get_authorization_header

__all__ = ['KeywordAuthentication']


class KeywordAuthentication(BaseAuthentication):
    """Reads the header once for every kind: a header with another keyword is left to the next class, and one with
    this keyword and no single credential after it gives the kind `''`, which it refuses in its own words."""

    KEYWORD: ClassVar[str]

    def authenticate(self, request):
        parts = get_authorization_header(request).split()
        if not parts or parts[0].decode() != self.KEYWORD:
            return None
        return self.credential(parts[1].decode() if len(parts) == 2 else '')

    def credential(self, sent: str) -> tuple:
        """The person and the `request.auth` the credential stands for, or `AuthenticationFailed`."""
        raise NotImplementedError

    def authenticate_header(self, request) -> str:
        return self.KEYWORD
