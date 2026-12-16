"""`GET, POST /api/organizations/<org_id>/connectors/`: a workspace's connectors, and adding one."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageOrgSettingsPermission, IsOrgManager

from apps.connectors.models import Connector
from apps.connectors.serializers import ConnectorSerializer, ConnectorWriteSerializer
from apps.connectors.services import ConnectorService, ConnectorSignIn

__all__ = ['ConnectorListView']


class ConnectorListView(APIView):
    """Any manager sees them; adding one takes the right to change the workspace's settings."""

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), CanManageOrgSettingsPermission()]
        return [IsAuthenticated(), IsOrgManager()]

    @extend_schema(responses={200: ConnectorSerializer(many=True)})
    def get(self, request, org_id):
        connectors = ConnectorSignIn.marked(request.user, list(Connector.objects.filter(organization_id=org_id)))
        return Response(ConnectorSerializer(connectors, many=True, context={'request': request}).data)

    @extend_schema(request=ConnectorWriteSerializer, responses={201: ConnectorSerializer})
    def post(self, request, org_id):
        organization = get_object_or_404(Organization.objects.active(), pk=org_id)
        given = ConnectorWriteSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        connector = ConnectorService().add(
            organization=organization, actor=request.user, name=data['name'], url=data['url'], auth=data['auth'],
            header_name=data.get('header_name', ''), credential=data.get('credential', ''),
        )
        return Response(ConnectorSerializer(connector, context={'request': request}).data, status=status.HTTP_201_CREATED)
