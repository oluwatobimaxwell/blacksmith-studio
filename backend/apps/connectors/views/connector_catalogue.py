"""`GET /api/organizations/<org_id>/connectors/catalogue/`: the popular services a workspace can connect."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import IsOrgManager

from apps.connectors.catalogue import ConnectorCatalogue
from apps.connectors.serializers import CatalogueEntrySerializer

__all__ = ['ConnectorCatalogueView']


class ConnectorCatalogueView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManager]

    @extend_schema(responses={200: CatalogueEntrySerializer(many=True)})
    def get(self, request, org_id):
        return Response(CatalogueEntrySerializer(ConnectorCatalogue.ENTRIES, many=True).data)
