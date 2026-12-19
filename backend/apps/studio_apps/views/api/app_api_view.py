"""`AppApiView` — a view of Studio's API for apps: called with an app's token, allowed by its grant."""

from __future__ import annotations

from typing import Any, ClassVar

from rest_framework.exceptions import PermissionDenied
from rest_framework.request import Request

from apps.studio_apps.authentication import AppTokenAuthentication
from apps.studio_apps.models import AppAuditAction
from apps.studio_apps.permissions import AppGrantPermission
from apps.studio_apps.services.app_audit import AppAudit
from apps.studio_apps.services.app_call_summary import AppCallSummary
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
    #: What its audit log calls the call; none for a view whose service writes its own entry.
    audit_action: ClassVar[str | None] = AppAuditAction.API_CALL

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

    def finalize_response(self, request, response, *args, **kwargs):
        """Every call made with an app's token is kept in its audit log, allowed or not."""
        response = super().finalize_response(request, response, *args, **kwargs)
        if self.audit_action and isinstance(request.auth, AppCaller):
            dated = f"/{kwargs.get('studio_api')}/"
            target = f'{request.method} {request.path.partition(dated)[2]}'
            outcome = AppAudit.outcome_of(response.status_code)
            AppAudit().called(request.auth, self.audit_action, target, outcome, self.audit_details(request, response))
        return response

    def audit_details(self, request: Request, response: Any) -> dict[str, Any]:
        return AppCallSummary().of(request, response)
