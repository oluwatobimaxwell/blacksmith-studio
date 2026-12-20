"""`DeveloperKeyAuthentication` — the apps CLI calling Studio with its key: `Authorization: DeveloperKey <key>`."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.exceptions import AuthenticationFailed

from apps.studio_apps.authentication.keyword_authentication import KeywordAuthentication
from apps.studio_apps.services.developer_keys import DeveloperKeys

__all__ = ['DeveloperKeyAuthentication']


class DeveloperKeyAuthentication(KeywordAuthentication):
    """`request.user` is the person the key is for, and `request.auth` the `DeveloperKey`, which
    `DeveloperKeyPermission` keeps to its own workspace."""

    KEYWORD: ClassVar[str] = 'DeveloperKey'

    def credential(self, sent: str):
        key = DeveloperKeys().of(sent)
        if key is None:
            raise AuthenticationFailed('This key is not good any more: sign in again with the CLI.')
        if key.session_id is not None:
            # Studio's key for a chat runs `dev` for its apps over the tunnel, and nothing else.
            raise AuthenticationFailed('This key only runs apps in its chat.')
        return key.user, key
