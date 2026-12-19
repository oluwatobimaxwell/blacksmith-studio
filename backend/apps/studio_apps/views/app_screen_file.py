"""`GET <origin label>.<apps domain>/<version>/<path>`: one of an outside app's screen files, on its own origin."""

from __future__ import annotations

from django.core.files.storage import default_storage
from django.http import FileResponse, Http404, HttpResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.clickjacking import xframe_options_exempt

from apps.studio_apps.models import AppVersion, InstallationStatus
from apps.studio_apps.services import AppHosting, AppScreenHeaders

__all__ = ['AppScreenFileView']


@method_decorator(xframe_options_exempt, name='dispatch')
class AppScreenFileView(View):
    """Only a version some workspace runs is served; its CSP, not X-Frame-Options, says Studio alone may frame it."""

    def get(self, request, version: str, path: str) -> HttpResponse:
        found = (
            AppVersion.objects.select_related('app')
            .filter(
                app__origin_label=AppHosting.label_of(request.META.get('HTTP_HOST', '')),
                version=version,
                installations__status=InstallationStatus.ACTIVE,
            )
            .first()
        )
        file = f'ui/{path}'
        if found is None or file not in found.files:
            raise Http404
        response = FileResponse(
            default_storage.open(found.stored_key(file), 'rb'), content_type=AppScreenHeaders.content_type(file)
        )
        return AppScreenHeaders().apply(response, found)
