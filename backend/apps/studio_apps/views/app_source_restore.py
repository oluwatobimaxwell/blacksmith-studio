"""`POST /api/organizations/<org_id>/apps/sources/<app_id>/<source_id>/restore/`: an older save brought back as
the app's newest source."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from apps.studio_apps.serializers import AppSourceSerializer
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from apps.studio_apps.views.app_source_view import AppSourceView

__all__ = ['AppSourceRestoreView']


class AppSourceRestoreView(AppSourceView):
    @extend_schema(request=None, responses={201: AppSourceSerializer})
    def post(self, request, org_id, app_id, source_id):
        restored = AppSourceHistory().restore(user=request.user, source=self.source())
        return Response(AppSourceSerializer(restored).data, status=status.HTTP_201_CREATED)
