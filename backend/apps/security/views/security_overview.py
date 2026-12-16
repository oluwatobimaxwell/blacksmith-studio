"""`GET /api/projects/<project_id>/security/`: where the project's security stands."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.security.serializers import SecurityOverviewSerializer
from apps.security.services import SecurityOverview

__all__ = ['SecurityOverviewView']


class SecurityOverviewView(APIView):
    """Everyone on the project sees it."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: SecurityOverviewSerializer})
    def get(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        return Response(SecurityOverviewSerializer(SecurityOverview.of(project)).data)
