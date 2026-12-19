"""`POST /api/apps/egress/check/`: the apps' egress proxy asking whether a backend is who it says, or may reach a
host. Answers 204 or 403, nothing else to read."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.permissions import AppEgressPermission
from apps.studio_apps.serializers.egress import AppEgressCheckSerializer
from apps.studio_apps.services.app_egress_check import AppEgressCheck

__all__ = ['AppEgressCheckView']


@extend_schema(exclude=True)
class AppEgressCheckView(APIView):
    authentication_classes: list = []
    permission_classes = [AppEgressPermission]

    def post(self, request):
        asked = AppEgressCheckSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        data = asked.validated_data
        allowed = AppEgressCheck().answer(data['backend'], secret=data.get('secret'), host=data.get('host'))
        return Response(status=status.HTTP_204_NO_CONTENT if allowed else status.HTTP_403_FORBIDDEN)
