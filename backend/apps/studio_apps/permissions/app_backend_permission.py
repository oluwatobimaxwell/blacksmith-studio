"""`AppBackendPermission` — a call made by an app's hosted backend, with its installation's secret."""

from __future__ import annotations

from rest_framework.permissions import BasePermission

from apps.studio_apps.models import AppBackend

__all__ = ['AppBackendPermission']


class AppBackendPermission(BasePermission):
    def has_permission(self, request, view) -> bool:
        return isinstance(request.auth, AppBackend)
