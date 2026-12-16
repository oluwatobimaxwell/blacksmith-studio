"""`PATCH /api/organizations/<org_id>/connectors/<connector_id>/tools/`: turn one of its tools on or off."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageOrgSettingsPermission

from apps.connectors.models import Connector
from apps.connectors.serializers import ConnectorSerializer, ConnectorToolSettingSerializer
from apps.connectors.services import ConnectorService

__all__ = ['ConnectorToolSettingView']


class ConnectorToolSettingView(APIView):
    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]

    @extend_schema(request=ConnectorToolSettingSerializer, responses={200: ConnectorSerializer})
    def patch(self, request, org_id, connector_id):
        connector = get_object_or_404(Connector, pk=connector_id, organization_id=org_id)
        given = ConnectorToolSettingSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        ConnectorService().set_tool(connector, given.validated_data['tool'], given.validated_data['setting'])
        return Response(ConnectorSerializer(connector, context={'request': request}).data)
