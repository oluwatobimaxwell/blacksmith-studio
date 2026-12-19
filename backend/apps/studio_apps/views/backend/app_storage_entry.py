"""`GET, PUT, DELETE /api/apps/backend/storage/<key>`: one key an app's backend keeps."""

from __future__ import annotations

from django.http import Http404
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from apps.studio_apps.serializers.backend import AppStorageEntrySerializer, AppStorageValueSerializer
from apps.studio_apps.storage import AppStorage
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppStorageEntryView']


class AppStorageEntryView(AppBackendView):
    @extend_schema(responses={200: AppStorageEntrySerializer})
    def get(self, request, key: str):
        entry = get_object_or_404(AppStorage(self.installation).entries(), key=key)
        return Response(AppStorageEntrySerializer(entry).data)

    @extend_schema(request=AppStorageValueSerializer, responses={200: AppStorageEntrySerializer})
    def put(self, request, key: str):
        given = AppStorageValueSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        entry = AppStorage(self.installation).put(key, given.validated_data['value'])
        return Response(AppStorageEntrySerializer(entry).data)

    @extend_schema(responses={204: None})
    def delete(self, request, key: str):
        if not AppStorage(self.installation).delete(key):
            raise Http404
        return Response(status=status.HTTP_204_NO_CONTENT)
