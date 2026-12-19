"""`AppTokenAuthentication` — an app calling Studio's API with its token: `Authorization: AppToken <token>`."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.exceptions import AuthenticationFailed

from apps.studio_apps.authentication.keyword_authentication import KeywordAuthentication
from apps.studio_apps.tokens import AppTokenReader

__all__ = ['AppTokenAuthentication']


class AppTokenAuthentication(KeywordAuthentication):
    """The request runs as the person the token acts for, with the token's `AppCaller` as `request.auth`."""

    KEYWORD: ClassVar[str] = 'AppToken'

    def credential(self, sent: str):
        if not sent:
            raise AuthenticationFailed('Send the token as "AppToken <token>".')
        caller = AppTokenReader().caller(sent)
        if caller is None:
            raise AuthenticationFailed('This token is no longer good. Ask Studio for a new one.')
        return caller.user, caller
