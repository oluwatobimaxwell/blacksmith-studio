"""`POST /api/organizations/<org_id>/connectors/catalogue/<key>/`: connect a built-in service with only its key."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageOrgSettingsPermission

from apps.connectors.serializers import CatalogueAddSerializer, ConnectorSerializer
from apps.connectors.services import ConnectorService

__all__ = ['ConnectorCatalogueAddView']


class ConnectorCatalogueAddView(APIView):
    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]

    @extend_schema(request=CatalogueAddSerializer, responses={201: ConnectorSerializer})
    def post(self, request, org_id, key):
        organization = get_object_or_404(Organization.objects.active(), pk=org_id)
        given = CatalogueAddSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        connector = ConnectorService().add_from_catalogue(
            organization=organization, actor=request.user, key=key, credential=given.validated_data.get('credential', ''),
        )
        return Response(ConnectorSerializer(connector, context={'request': request}).data, status=status.HTTP_201_CREATED)
