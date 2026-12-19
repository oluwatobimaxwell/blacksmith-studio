"""`AppTokenAuthentication` — an app calling Studio's API with its token: `Authorization: AppToken <token>`."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from apps.studio_apps.tokens import AppTokenReader

__all__ = ['AppTokenAuthentication']


class AppTokenAuthentication(BaseAuthentication):
    """The request runs as the person the token acts for, with the token's `AppCaller` as `request.auth`."""

    KEYWORD: ClassVar[str] = 'AppToken'

    def authenticate(self, request):
        parts = get_authorization_header(request).split()
        if not parts or parts[0].decode() != self.KEYWORD:
            return None
        if len(parts) != 2:
            raise AuthenticationFailed('Send the token as "AppToken <token>".')
        caller = AppTokenReader().caller(parts[1].decode())
        if caller is None:
            raise AuthenticationFailed('This token is no longer good. Ask Studio for a new one.')
        return caller.user, caller

    def authenticate_header(self, request) -> str:
        return self.KEYWORD
