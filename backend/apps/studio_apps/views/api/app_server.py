"""`/api/apps/<date>/server/<path>`: a screen's call to its app's own backend, passed on by Studio."""

from __future__ import annotations

import requests
from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework.views import APIView

from apps.studio_apps.models import AppBackend, BackendState
from apps.studio_apps.permissions import AppCallerPermission
from apps.studio_apps.proxying import AppServerTooLarge, BackendUnavailable
from apps.studio_apps.services.app_server_proxy import AppServerProxy
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppServerView']


@extend_schema(exclude=True)
class AppServerView(AppApiView, APIView):
    """Any path and method the app's backend serves, called with the person's app token: the backend acts for them
    and gets their token to call Studio's API with. An app without a backend has nothing here."""

    #: Whatever its grant: the backend reaches the workspace's data only through Studio's API, which checks it.
    permission_classes = [AppCallerPermission]

    def forward(self, request, path: str, **kwargs) -> HttpResponse:
        caller = self.caller
        backend = AppBackend.objects.filter(
            installation=caller.installation, version=caller.installation.version, state=BackendState.RUNNING
        ).first()
        if backend is None:
            raise BackendUnavailable
        try:
            answer = AppServerProxy().forward(
                backend,
                caller,
                method=request.method,
                path=path,
                query=request.META.get('QUERY_STRING', ''),
                headers=request.headers,
                body=request.body,
            )
        except AppServerTooLarge:
            raise BackendUnavailable("This app's backend answered with more than Studio passes on.") from None
        except requests.RequestException:
            raise BackendUnavailable from None
        return HttpResponse(answer.body, status=answer.status, content_type=answer.content_type)

    get = post = put = patch = delete = forward
