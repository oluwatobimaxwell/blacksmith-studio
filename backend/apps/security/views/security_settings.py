"""`PATCH /api/projects/<project_id>/security/settings/`: how the project is scanned."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.security.models import SecuritySettings
from apps.security.serializers import SecuritySettingsSerializer

__all__ = ['SecuritySettingsView']


class SecuritySettingsView(APIView):
    """Whoever can manage the project."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=SecuritySettingsSerializer, responses={200: SecuritySettingsSerializer})
    def patch(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        ProjectAccess.require_can_manage_project(request.user, project)
        given = SecuritySettingsSerializer(SecuritySettings.of(project), data=request.data, partial=True)
        given.is_valid(raise_exception=True)
        given.save()
        return Response(given.data)
