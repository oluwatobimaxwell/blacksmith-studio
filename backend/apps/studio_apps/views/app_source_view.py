"""`AppSourceView`: a view of the source kept in Studio for one of a workspace's own apps, for those who may change it."""

from __future__ import annotations

from functools import cached_property

from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated

from apps.studio_apps.models import App, AppSource
from apps.studio_apps.sources.app_source_access import AppSourceAccess
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppSourceView']


class AppSourceView(AppRefusalView):
    """Routed with `org_id` and `app_id`, and `source_id` for one save; another workspace's app, or a save of another
    app, is a 404."""

    permission_classes = [IsAuthenticated]

    @cached_property
    def app(self) -> App:
        app = (
            App.objects.select_related('publisher')
            .filter(pk=self.kwargs['app_id'], publisher_id=self.kwargs['org_id'])
            .first()
        )
        if app is None:
            raise Http404
        refusal = AppSourceAccess.refusal(self.request.user, app)
        if refusal:
            raise PermissionDenied(refusal)
        return app

    def source(self) -> AppSource:
        return get_object_or_404(AppSource, pk=self.kwargs['source_id'], app=self.app)
