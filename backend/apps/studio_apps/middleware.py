"""`AppScreensMiddleware` — an outside app's own origin answers with its screens, and nothing else of Studio's."""

from __future__ import annotations

from apps.studio_apps.services.app_hosting import AppHosting

__all__ = ['AppScreensMiddleware']


class AppScreensMiddleware:
    def __init__(self, get_response) -> None:
        self.get_response = get_response

    def __call__(self, request):
        if AppHosting.label_of(request.META.get('HTTP_HOST', '')):
            request.urlconf = 'apps.studio_apps.urls.screens'
        return self.get_response(request)
