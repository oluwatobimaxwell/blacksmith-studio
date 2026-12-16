"""`GET /api/projects/<project_id>/connectors/`: the workspace's connectors, and which the project has on."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.connectors.serializers import ProjectConnectorSerializer
from apps.connectors.services import ConnectorSignIn, ProjectConnectors

__all__ = ['ProjectConnectorListView']


class ProjectConnectorListView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: ProjectConnectorSerializer(many=True)})
    def get(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        connectors = ConnectorSignIn.marked(request.user, ProjectConnectors.of(project))
        return Response(ProjectConnectorSerializer(connectors, many=True, context={'request': request}).data)
