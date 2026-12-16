"""`POST, DELETE /api/projects/<project_id>/connectors/<connector_id>/account/`: sign in to a connector's service
with your own account, so your chats' agents can call it as you, or sign out of it."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.connectors.models import Connector
from apps.connectors.serializers import ConnectorAccountStartSerializer, ConnectorSignInLinkSerializer
from apps.connectors.services import ConnectorSignIn

__all__ = ['ProjectConnectorAccountView']


class ProjectConnectorAccountView(APIView):
    """Anyone in the project, for the connectors of its workspace."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=ConnectorAccountStartSerializer, responses={200: ConnectorSignInLinkSerializer})
    def post(self, request, project_id, connector_id):
        connector = self._connector(request, project_id, connector_id)
        given = ConnectorAccountStartSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        return Response({'authorize_url': ConnectorSignIn().start_connect(connector, request.user, return_to=given.validated_data['return_to'])})

    @extend_schema(responses={204: None})
    def delete(self, request, project_id, connector_id):
        ConnectorSignIn().forget(self._connector(request, project_id, connector_id), request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @staticmethod
    def _connector(request, project_id, connector_id) -> Connector:
        project = ProjectAccess.require_project(request.user, project_id)
        return get_object_or_404(Connector, pk=connector_id, organization_id=project.organization_id)
