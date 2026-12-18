"""`PATCH, DELETE /api/organizations/<org_id>/apps/<installation_id>/`: change an installed app, or remove it."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageAppsPermission

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppInstallation, InstallationStatus
from apps.studio_apps.serializers import AppInstallationSerializer, AppInstallationWriteSerializer
from apps.studio_apps.services import AppInstallationService

__all__ = ['AppInstallationDetailView']


class AppInstallationDetailView(APIView):
    permission_classes = [IsAuthenticated, CanManageAppsPermission]

    @extend_schema(request=AppInstallationWriteSerializer, responses={200: AppInstallationSerializer})
    def patch(self, request, org_id, installation_id):
        installation = self._installation(org_id, installation_id)
        given = AppInstallationWriteSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        service = AppInstallationService()
        if 'project_selection' in data:
            service.choose_projects(installation, data['project_selection'], data['projects'])
        if 'status' in data:
            service.set_status(installation, data['status'])
        return Response(AppInstallationSerializer(self._installation(org_id, installation_id)).data)

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, installation_id):
        AppInstallationService().set_status(self._installation(org_id, installation_id), InstallationStatus.REMOVED)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def handle_exception(self, exc):
        """A refused change is the person's to fix, so it answers 400 with its sentence."""
        if isinstance(exc, AppRefused):
            exc = ValidationError({'detail': exc.said})
        return super().handle_exception(exc)

    @staticmethod
    def _installation(org_id, installation_id) -> AppInstallation:
        return get_object_or_404(
            AppInstallation.objects.select_related('app', 'organization').prefetch_related('project_links'),
            pk=installation_id,
            organization_id=org_id,
        )
