"""`PATCH, DELETE /api/organizations/<org_id>/apps/<installation_id>/`: change an installed app, or remove it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from apps.studio_apps.models import InstallationStatus
from apps.studio_apps.serializers import AppInstallationSerializer, AppInstallationWriteSerializer
from apps.studio_apps.services import AppInstallationService
from apps.studio_apps.views.workspace_installation_view import WorkspaceInstallationView

__all__ = ['AppInstallationDetailView']


class AppInstallationDetailView(WorkspaceInstallationView):
    @extend_schema(request=AppInstallationWriteSerializer, responses={200: AppInstallationSerializer})
    def patch(self, request, org_id, installation_id):
        installation = self.installation()
        given = AppInstallationWriteSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        service = AppInstallationService()
        if 'project_selection' in data:
            service.choose_projects(installation, data['project_selection'], data['projects'], by=request.user)
        if 'status' in data:
            service.set_status(installation, data['status'], by=request.user)
        return Response(AppInstallationSerializer(self.installation(), context={'request': request}).data)

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, installation_id):
        installation = self.installation()
        AppInstallationService().set_status(installation, InstallationStatus.REMOVED, by=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
