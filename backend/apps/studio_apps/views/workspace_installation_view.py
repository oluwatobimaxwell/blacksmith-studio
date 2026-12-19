"""`WorkspaceInstallationView`: a view of one app installed in a workspace, for the workspace's app admins."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from apps.organizations.permissions import CanManageAppsPermission
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['WorkspaceInstallationView']


class WorkspaceInstallationView(AppRefusalView):
    """Routed with `org_id` and `installation_id`; another workspace's installation is a 404."""

    permission_classes = [IsAuthenticated, CanManageAppsPermission]

    def installation(self) -> AppInstallation:
        return get_object_or_404(
            AppInstallation.objects.for_display(),
            pk=self.kwargs['installation_id'],
            organization_id=self.kwargs['org_id'],
        )
