"""`GET, DELETE /api/apps/backend/files/<id>/`: a link to read one file, and deleting it."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from apps.studio_apps.serializers.backend import AppFileLinkSerializer
from apps.studio_apps.storage import AppFiles
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppFileDetailView']


class AppFileDetailView(AppBackendView):
    @extend_schema(responses={200: AppFileLinkSerializer})
    def get(self, request, file_id):
        files = AppFiles(self.installation)
        file = get_object_or_404(files.stored(), pk=file_id)
        return Response(AppFileLinkSerializer({'file': file, 'url': files.url(file)}).data)

    @extend_schema(responses={204: None})
    def delete(self, request, file_id):
        files = AppFiles(self.installation)
        files.delete(get_object_or_404(files.all(), pk=file_id))
        return Response(status=status.HTTP_204_NO_CONTENT)
