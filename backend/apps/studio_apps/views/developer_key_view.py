"""`DeveloperKeyView` — a workspace apps view the apps CLI may call with its key, as well as a person signed in."""

from __future__ import annotations

from rest_framework.permissions import IsAuthenticated
from rest_framework.settings import api_settings

from apps.organizations.permissions import CanManageAppsPermission
from apps.studio_apps.authentication import DeveloperKeyAuthentication
from apps.studio_apps.permissions import DeveloperKeyPermission
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['DeveloperKeyView']


class DeveloperKeyView(AppRefusalView):
    """A key acts as its person, so their right to manage the workspace's apps is checked as for anyone, and only in
    the key's own workspace."""

    authentication_classes = [*api_settings.DEFAULT_AUTHENTICATION_CLASSES, DeveloperKeyAuthentication]
    permission_classes = [IsAuthenticated, DeveloperKeyPermission, CanManageAppsPermission]
