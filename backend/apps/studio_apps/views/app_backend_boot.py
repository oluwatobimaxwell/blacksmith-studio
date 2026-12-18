"""`GET /api/apps/backend/boot/`: what an app's hosted backend runs, asked by its container as it starts."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.authentication import AppBackendAuthentication
from apps.studio_apps.permissions import AppBackendPermission
from apps.studio_apps.serializers.app_backend_boot import AppBackendBootSerializer
from apps.uploads.services.bucket import Bucket

__all__ = ['AppBackendBootView']


class AppBackendBootView(APIView):
    """A signed link to its version's bundle, which the container fetches straight from the bucket, and the file its
    manifest starts the server from."""

    authentication_classes = [AppBackendAuthentication]
    permission_classes = [AppBackendPermission]

    @extend_schema(responses={200: AppBackendBootSerializer})
    def get(self, request):
        version = request.auth.version
        return Response(
            AppBackendBootSerializer(
                {'bundle_url': Bucket().get_url(version.bundle_key), 'entry': version.declared.server.entry}
            ).data
        )
