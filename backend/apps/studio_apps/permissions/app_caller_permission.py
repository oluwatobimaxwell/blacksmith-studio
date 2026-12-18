"""`AppCallerPermission` — a call made with an app's token for a person, whatever it reaches."""

from __future__ import annotations

from rest_framework.permissions import BasePermission

from apps.studio_apps.tokens import AppCaller

__all__ = ['AppCallerPermission']


class AppCallerPermission(BasePermission):
    def has_permission(self, request, view) -> bool:
        return isinstance(request.auth, AppCaller)
