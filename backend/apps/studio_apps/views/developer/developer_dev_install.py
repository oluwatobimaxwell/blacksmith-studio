"""`DELETE /api/apps/developer/dev-installs/<app_id>/`: `blacksmith-apps dev --remove`, the key's own dev install."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.authentication import DeveloperKeyAuthentication
from apps.studio_apps.services.app_dev_installs import AppDevInstalls

__all__ = ['DeveloperDevInstallView']


class DeveloperDevInstallView(APIView):
    authentication_classes = [DeveloperKeyAuthentication]
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={204: None})
    def delete(self, request, app_id: str):
        if not AppDevInstalls.remove(request.auth, app_id):
            raise NotFound(f'You have no dev install of {app_id} in this workspace.')
        return Response(status=204)
