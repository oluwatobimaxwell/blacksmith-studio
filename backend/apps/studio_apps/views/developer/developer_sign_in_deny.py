"""`POST /api/apps/developer/sign-ins/<code>/deny/`: the person turning a CLI's sign-in away."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.studio_apps.services.developer_sign_ins import DeveloperSignIns
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['DeveloperSignInDenyView']


class DeveloperSignInDenyView(AppRefusalView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request, code: str):
        sign_ins = DeveloperSignIns()
        sign_ins.deny(sign_ins.waiting(code), user=request.user)
        return Response(status=204)
