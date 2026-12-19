"""`GET /api/organizations/<org_id>/apps/sources/<app_id>/<source_id>/download/`: a signed link to one saved
archive, as a zip."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.studio_apps.serializers import AppSourceLinkSerializer
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from apps.studio_apps.views.app_source_view import AppSourceView

__all__ = ['AppSourceDownloadView']


class AppSourceDownloadView(AppSourceView):
    @extend_schema(responses={200: AppSourceLinkSerializer})
    def get(self, request, org_id, app_id, source_id):
        return Response(AppSourceLinkSerializer({'url': AppSourceHistory().download_url(self.source())}).data)
