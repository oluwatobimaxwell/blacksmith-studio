"""`AppBackendAuthentication` — an app's hosted backend calling Studio with its installation's secret:
`Authorization: AppBackend <token>`, as `AppBackend.new_token` made it."""

from __future__ import annotations

from typing import ClassVar

from django.contrib.auth.models import AnonymousUser
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from apps.studio_apps.models import AppBackend, InstallationStatus
from utils.uuid_text import UuidText

__all__ = ['AppBackendAuthentication']


class AppBackendAuthentication(BaseAuthentication):
    """It acts for no person, so `request.user` is anonymous and `request.auth` is the `AppBackend`. Good only while
    its installation is active and the secret is the one its running container was started with."""

    KEYWORD: ClassVar[str] = 'AppBackend'

    def authenticate(self, request):
        parts = get_authorization_header(request).split()
        if not parts or parts[0].decode() != self.KEYWORD:
            return None
        backend_id, secret = AppBackend.split(parts[1].decode() if len(parts) == 2 else '')
        backend = (
            AppBackend.objects.select_related('installation', 'version')
            .filter(pk=backend_id, installation__status=InstallationStatus.ACTIVE)
            .first()
            if UuidText.is_valid(backend_id)
            else None
        )
        if backend is None or not backend.answers_to(secret):
            raise AuthenticationFailed('This backend secret is not good: Studio starts the backend with its own.')
        return AnonymousUser(), backend

    def authenticate_header(self, request) -> str:
        return self.KEYWORD
