"""`AppGrantPermission` — a call allowed by what the workspace granted the app, in the view's data area."""

from __future__ import annotations

from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.studio_apps.models import DataAccess
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppGrantPermission']


class AppGrantPermission(BasePermission):
    """Reads need the area's `read` or `change`, anything else its `change`. The view names its area (`data_area`), and
    the access it needs where that is neither (`data_access`, as email's `send`)."""

    def has_permission(self, request, view) -> bool:
        caller = request.auth
        if not isinstance(caller, AppCaller):
            return False
        access = getattr(view, 'data_access', None) or (
            DataAccess.READ if request.method in SAFE_METHODS else DataAccess.CHANGE
        )
        refusal = caller.refusal(view.data_area, access)
        if refusal:
            self.message = refusal
        return refusal is None
