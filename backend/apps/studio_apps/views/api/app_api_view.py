"""`AppApiView` — a view of Studio's API for apps: called with an app's token, allowed by its grant."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.exceptions import PermissionDenied

from apps.studio_apps.authentication import AppTokenAuthentication
from apps.studio_apps.permissions import AppGrantPermission
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppApiView']


class AppApiView:
    """Mixed into a DRF view, before it, which names the data area it serves and its `queryset`. Only app tokens are taken: a person's own session
    never calls this API."""

    authentication_classes = [AppTokenAuthentication]
    permission_classes = [AppGrantPermission]
    data_area: ClassVar[str]
    #: How the view's `queryset` reaches its project.
    project_field: ClassVar[str] = 'project'

    @property
    def caller(self) -> AppCaller:
        return self.request.auth

    def initial(self, request, *args, **kwargs):
        """An app calls the API at the date its manifest names, and no other."""
        super().initial(request, *args, **kwargs)
        dated = self.caller.installation.version.declared.studio_api
        if kwargs['studio_api'] != dated:
            raise PermissionDenied(f"This app uses Studio's API of {dated}: call it at /api/apps/{dated}/.")

    def get_queryset(self):
        """The view's `queryset`, of the token's project only."""
        queryset = super().get_queryset()
        if getattr(self, 'swagger_fake_view', False):
            return queryset.none()
        return queryset.filter(**{self.project_field: self.caller.project})
