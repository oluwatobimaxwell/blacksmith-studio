"""`GET <origin label>.<apps domain>/_icon/<name>`: the icon Studio keeps for an app, served on the app's own origin."""

from __future__ import annotations

from django.http import Http404, HttpResponse
from django.views import View

from apps.studio_apps.models import App
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.services.app_screen_headers import AppScreenHeaders
from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper

__all__ = ['AppIconFileView']


class AppIconFileView(View):
    """Only the icon the app has now, by its name, which changes when the icon does."""

    def get(self, request, name: str) -> HttpResponse:
        app = App.objects.filter(origin_label=AppHosting.label_of(request.META.get('HTTP_HOST', ''))).first()
        if app is None or not app.logo_key or AppIconKeeper.name_of(app.logo_key) != name:
            raise Http404
        response = HttpResponse(AppIconKeeper().read(app.logo_key), content_type=AppScreenHeaders.content_type(name))
        return AppScreenHeaders.apply_image(response)
