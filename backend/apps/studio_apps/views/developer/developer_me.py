"""`GET /api/apps/developer/me/`: who the apps CLI's key is for, and which workspace."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.authentication import DeveloperKeyAuthentication
from apps.studio_apps.serializers.developer import DeveloperMeSerializer

__all__ = ['DeveloperMeView']


class DeveloperMeView(APIView):
    authentication_classes = [DeveloperKeyAuthentication]
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: DeveloperMeSerializer})
    def get(self, request):
        return Response(DeveloperMeSerializer(request.auth).data)

    @extend_schema(responses={204: None})
    def delete(self, request):
        """Signing out: the key is forgotten."""
        request.auth.delete()
        return Response(status=204)
