"""`GET /api/apps/backend/boot/`: what an app's hosted backend runs, asked by its container as it starts."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.studio_apps.serializers.backend import AppBackendBootSerializer
from apps.studio_apps.views.backend.app_backend_view import AppBackendView
from apps.uploads.services.bucket import Bucket

__all__ = ['AppBackendBootView']


class AppBackendBootView(AppBackendView):
    """A signed link to its version's bundle, which the container fetches straight from the bucket, the file its
    manifest starts the server from, and the key Studio signs its calls with."""

    @extend_schema(responses={200: AppBackendBootSerializer})
    def get(self, request):
        version = self.backend.version
        return Response(
            AppBackendBootSerializer(
                {
                    'bundle_url': Bucket().get_url(version.bundle_key),
                    'entry': version.declared.server.entry,
                    'call_key': self.backend.call_key,
                }
            ).data
        )
