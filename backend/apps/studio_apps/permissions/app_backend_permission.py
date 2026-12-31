"""`AppBackendPermission` — a call made by an app's hosted backend, with its installation's secret."""

from __future__ import annotations

from rest_framework.permissions import BasePermission

from apps.studio_apps.grants import AppGrant
from apps.studio_apps.models import AppBackend

__all__ = ['AppBackendPermission']


class AppBackendPermission(BasePermission):
    """A view that names a data area (`data_area`, `data_access`) also needs the installation's grant to reach it."""

    def has_permission(self, request, view) -> bool:
        backend = request.auth
        if not isinstance(backend, AppBackend):
            return False
        area = getattr(view, 'data_area', None)
        refusal = area and AppGrant.refusal(backend.installation.granted, area, view.data_access)
        if refusal:
            self.message = refusal
        return not refusal
