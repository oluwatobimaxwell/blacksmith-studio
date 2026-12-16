"""The signed-in developer's studio settings in one workspace: `GET` and `PUT /api/studio-settings/<org_id>/`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization

from apps.users.models import StudioSettings
from apps.users.serializers.studio_settings import StudioSettingsSerializer

__all__ = ['StudioSettingsView']


class StudioSettingsView(APIView):
    """Only ever the caller's own, in a workspace they belong to; any other workspace is a 404, as for one that does
    not exist."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: StudioSettingsSerializer})
    def get(self, request: Request, org_id: str) -> Response:
        return Response(StudioSettingsSerializer(self._settings(request, org_id)).data)

    @extend_schema(request=StudioSettingsSerializer, responses={200: StudioSettingsSerializer})
    def put(self, request: Request, org_id: str) -> Response:
        serializer = StudioSettingsSerializer(self._settings(request, org_id), data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @staticmethod
    def _settings(request: Request, org_id: str) -> StudioSettings:
        organization = get_object_or_404(Organization.objects.where_user_belongs(request.user), pk=org_id)
        return StudioSettings.for_member(request.user, organization)
