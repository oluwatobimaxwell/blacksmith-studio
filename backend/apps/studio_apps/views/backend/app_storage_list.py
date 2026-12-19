"""`GET /api/apps/backend/storage/?prefix=`: the keys an app's backend keeps, by key."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView

from apps.studio_apps.serializers.backend import AppStorageEntrySerializer
from apps.studio_apps.storage import AppStorage
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppStorageListView']


@extend_schema(parameters=[OpenApiParameter('prefix', str, description='Only keys that start with this.')])
class AppStorageListView(AppBackendView, ListAPIView):
    serializer_class = AppStorageEntrySerializer

    def get_queryset(self):
        return AppStorage(self.installation).entries(self.request.query_params.get('prefix', ''))
