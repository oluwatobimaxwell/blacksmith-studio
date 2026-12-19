"""`GET /api/apps/developer/sign-ins/<code>/`: a waiting CLI sign-in, for the person to approve or deny."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.studio_apps.serializers.developer import DeveloperSignInSerializer
from apps.studio_apps.services.developer_sign_ins import DeveloperSignIns
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['DeveloperSignInDetailView']


class DeveloperSignInDetailView(AppRefusalView):
    @extend_schema(responses={200: DeveloperSignInSerializer})
    def get(self, request, code: str):
        sign_in = DeveloperSignIns().waiting(code)
        return Response(DeveloperSignInSerializer(sign_in, context={'request': request}).data)
