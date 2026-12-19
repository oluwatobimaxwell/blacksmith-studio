"""`DeveloperKeyPermission` — a CLI key reaches only its own workspace's apps."""

from __future__ import annotations

from rest_framework.permissions import BasePermission

from apps.studio_apps.models import DeveloperKey

__all__ = ['DeveloperKeyPermission']


class DeveloperKeyPermission(BasePermission):
    """Signed in some other way, this asks nothing; with a key, the workspace in the URL must be the key's.
    Whether the person may still manage apps there is the view's own capability check."""

    message = 'This key is for another workspace.'

    def has_permission(self, request, view) -> bool:
        key = request.auth
        if not isinstance(key, DeveloperKey):
            return True
        return str(view.kwargs.get('org_id', '')) == str(key.organization_id)
