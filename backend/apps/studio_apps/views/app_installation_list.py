"""`GET /api/organizations/<org_id>/apps/`: the apps installed in a workspace."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import IsOrgManager

from apps.studio_apps.models import AppInstallation, InstallationStatus
from apps.studio_apps.serializers import AppInstallationSerializer

__all__ = ['AppInstallationListView']


class AppInstallationListView(APIView):
    """Any manager sees them; a removed one is left out."""

    permission_classes = [IsAuthenticated, IsOrgManager]

    @extend_schema(responses={200: AppInstallationSerializer(many=True)})
    def get(self, request, org_id):
        installations = (
            AppInstallation.objects.filter(organization_id=org_id)
            .exclude(status=InstallationStatus.REMOVED)
            .select_related('app', 'version__app')
            .prefetch_related('project_links')
        )
        return Response(AppInstallationSerializer(installations, many=True).data)
