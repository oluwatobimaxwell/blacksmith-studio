"""`AppBuildView`: the workspace's apps being built in Studio. Who may build them is the builder's to say."""

from __future__ import annotations

from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from apps.organizations.models import Organization
from apps.projects.access import ProjectAccess
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppBuildView']


class AppBuildView(AppRefusalView):
    """Routed with `org_id`."""

    permission_classes = [IsAuthenticated]

    def workspace(self) -> Organization:
        return get_object_or_404(Organization, pk=self.kwargs['org_id'])

    def project_in(self, project_id):
        """One of the workspace's projects the person is on."""
        project = ProjectAccess.require_project(self.request.user, project_id)
        if str(project.organization_id) != str(self.kwargs['org_id']):
            raise PermissionDenied('That project is in another workspace.')
        return project
