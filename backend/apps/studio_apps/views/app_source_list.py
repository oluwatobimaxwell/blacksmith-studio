"""`GET /api/organizations/<org_id>/apps/sources/<app_id>/`: the app's saved source, newest first, a page at a time.
The newest is the app's code now."""

from __future__ import annotations

from rest_framework.generics import ListAPIView

from apps.studio_apps.models import AppSource
from apps.studio_apps.serializers import AppSourceSerializer
from apps.studio_apps.views.app_source_view import AppSourceView

__all__ = ['AppSourceListView']


class AppSourceListView(AppSourceView, ListAPIView):
    serializer_class = AppSourceSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return AppSource.objects.none()
        return self.app.sources.select_related('saved_by').prefetch_related('versions')
