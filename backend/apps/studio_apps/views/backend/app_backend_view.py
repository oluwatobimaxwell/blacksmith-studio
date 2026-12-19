"""`AppBackendView` — a view an app's hosted backend calls with its container's token."""

from __future__ import annotations

from apps.studio_apps.authentication import AppBackendAuthentication
from apps.studio_apps.models import AppBackend, AppInstallation
from apps.studio_apps.permissions import AppBackendPermission
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppBackendView']


class AppBackendView(AppRefusalView):
    """Reaches only its own installation's data, and refusals answer 400 with their sentence."""

    authentication_classes = [AppBackendAuthentication]
    permission_classes = [AppBackendPermission]

    @property
    def backend(self) -> AppBackend:
        return self.request.auth

    @property
    def installation(self) -> AppInstallation:
        return self.backend.installation
