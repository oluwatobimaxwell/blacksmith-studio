"""`GET <origin label>.<apps domain>/<version>/<path>`: one of an outside app's screen files, on its own origin."""

from __future__ import annotations

from collections.abc import Mapping
from typing import ClassVar

from django.core.files.storage import default_storage
from django.http import FileResponse, Http404, HttpResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.clickjacking import xframe_options_exempt

from apps.studio_apps.models import AppVersion
from apps.studio_apps.services import AppHosting, AppScreenHeaders
from apps.studio_apps.services.dev_screen_files import DevScreenFiles

__all__ = ['AppScreenFileView']


@method_decorator(xframe_options_exempt, name='dispatch')
class AppScreenFileView(View):
    """Only a version some workspace runs is served; its CSP, not X-Frame-Options, says Studio alone may frame it."""

    DEV_NOT_RUNNING: ClassVar[str] = (
        "This app runs from its developer's machine, and blacksmith-apps dev is not running."
    )

    def get(self, request, version: str, path: str) -> HttpResponse:
        found = AppVersion.served(AppHosting.label_of(request.META.get('HTTP_HOST', '')), version)
        file = f'ui/{path}'
        if found is not None and found.app.is_in_development:
            query = request.META.get('QUERY_STRING', '')
            asked = f'{file}?{query}' if query else file
            return AppScreenHeaders().apply(self._from_developer(found, asked, request.headers), found)
        if found is None or file not in found.files:
            raise Http404
        response = FileResponse(
            default_storage.open(found.stored_key(file), 'rb'), content_type=AppScreenHeaders.content_type(file)
        )
        return AppScreenHeaders().apply(response, found)

    @classmethod
    def _from_developer(cls, version: AppVersion, file: str, headers: Mapping[str, str]) -> HttpResponse:
        answer = DevScreenFiles().fetch(version, file, dict(headers))
        if answer is None:
            return HttpResponse(cls.DEV_NOT_RUNNING, status=503, content_type='text/plain')
        if answer.status == 404:
            raise Http404
        # As the dev server says: it serves `.tsx` and `?import` as scripts, which a file's extension does not show.
        return HttpResponse(answer.body, status=answer.status, content_type=answer.content_type)
