"""`POST /api/apps/backend/files/<id>/confirm/`: an app's backend has put a granted file."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.studio_apps.serializers.backend import AppFileSerializer
from apps.studio_apps.storage import AppFiles
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppFileConfirmView']


class AppFileConfirmView(AppBackendView):
    @extend_schema(request=None, responses={200: AppFileSerializer})
    def post(self, request, file_id):
        files = AppFiles(self.installation)
        return Response(AppFileSerializer(files.confirm(get_object_or_404(files.all(), pk=file_id))).data)
