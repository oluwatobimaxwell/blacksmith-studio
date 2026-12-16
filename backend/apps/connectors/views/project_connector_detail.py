"""`PATCH /api/projects/<project_id>/connectors/<connector_id>/`: turn a workspace connector on or off for a project."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.connectors.models import Connector
from apps.connectors.serializers import ProjectConnectorSerializer, ProjectConnectorToggleSerializer
from apps.connectors.services import ProjectConnectors

__all__ = ['ProjectConnectorDetailView']


class ProjectConnectorDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=ProjectConnectorToggleSerializer, responses={200: ProjectConnectorSerializer})
    def patch(self, request, project_id, connector_id):
        project = ProjectAccess.require_project(request.user, project_id)
        ProjectAccess.require_can_manage_project(request.user, project)
        connector = get_object_or_404(Connector, pk=connector_id)
        given = ProjectConnectorToggleSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        ProjectConnectors.set_enabled(project, connector, given.validated_data['is_enabled'])
        connector.is_on_for_project = given.validated_data['is_enabled']
        return Response(ProjectConnectorSerializer(connector, context={'request': request}).data)
