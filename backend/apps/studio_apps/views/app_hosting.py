"""`GET /api/organizations/<org_id>/apps/hosting/`: whether this server runs outside apps."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import IsOrgManager

from apps.studio_apps.serializers import AppHostingSerializer
from apps.studio_apps.services import AppHosting

__all__ = ['AppHostingView']


class AppHostingView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManager]

    @extend_schema(responses={200: AppHostingSerializer})
    def get(self, request, org_id):
        refusal = AppHosting.refusal()
        return Response(AppHostingSerializer({'available': not refusal, 'reason': refusal}).data)
