"""`GET, POST /api/apps/backend/files/`: the files an app's backend keeps, and a link to put a new one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.response import Response

from apps.studio_apps.serializers.backend import AppFileGrantSerializer, AppFileLinkSerializer, AppFileSerializer
from apps.studio_apps.storage import AppFiles
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppFileListView']


class AppFileListView(AppBackendView, ListAPIView):
    """Stored files only. A new one is granted here, put to the link straight to the bucket, then confirmed."""

    serializer_class = AppFileSerializer

    def get_queryset(self):
        return AppFiles(self.installation).stored()

    @extend_schema(request=AppFileGrantSerializer, responses={201: AppFileLinkSerializer})
    def post(self, request):
        given = AppFileGrantSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        file, url = AppFiles(self.installation).grant(**given.validated_data)
        return Response(AppFileLinkSerializer({'file': file, 'url': url}).data, status=status.HTTP_201_CREATED)
