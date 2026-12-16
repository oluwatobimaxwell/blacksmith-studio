"""`POST /api/organizations/<org_id>/connectors/<connector_id>/refresh/`: list the server's tools again."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageOrgSettingsPermission

from apps.connectors.models import Connector
from apps.connectors.serializers import ConnectorSerializer
from apps.connectors.services import ConnectorService, ConnectorSignIn

__all__ = ['ConnectorRefreshView']


class ConnectorRefreshView(APIView):
    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]

    @extend_schema(request=None, responses={200: ConnectorSerializer})
    def post(self, request, org_id, connector_id):
        connector = get_object_or_404(Connector, pk=connector_id, organization_id=org_id)
        ConnectorService().refresh(connector, token=ConnectorSignIn().token_for(connector, request.user))
        return Response(ConnectorSerializer(connector, context={'request': request}).data)
