"""`PATCH, DELETE /api/organizations/<org_id>/connectors/<connector_id>/`: changing or removing a connector."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageOrgSettingsPermission

from apps.connectors.models import Connector
from apps.connectors.serializers import ConnectorSerializer, ConnectorWriteSerializer
from apps.connectors.services import ConnectorService

__all__ = ['ConnectorDetailView']


class ConnectorDetailView(APIView):
    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]

    @extend_schema(request=ConnectorWriteSerializer(partial=True), responses={200: ConnectorSerializer})
    def patch(self, request, org_id, connector_id):
        connector = get_object_or_404(Connector, pk=connector_id, organization_id=org_id)
        given = ConnectorWriteSerializer(data=request.data, partial=True)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        ConnectorService().change(
            connector, name=data.get('name'), url=data.get('url'), auth=data.get('auth'),
            header_name=data.get('header_name'), credential=data.get('credential'), is_enabled=data.get('is_enabled'),
        )
        return Response(ConnectorSerializer(connector, context={'request': request}).data)

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, connector_id):
        ConnectorService().remove(get_object_or_404(Connector, pk=connector_id, organization_id=org_id))
        return Response(status=status.HTTP_204_NO_CONTENT)
