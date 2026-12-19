"""`POST /api/apps/developer/sign-ins/<code>/approve/`: the person approving a CLI's sign-in for one workspace."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.organizations.models import Organization
from apps.studio_apps.serializers.developer import DeveloperSignInApproveSerializer
from apps.studio_apps.services.developer_sign_ins import DeveloperSignIns
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['DeveloperSignInApproveView']


class DeveloperSignInApproveView(AppRefusalView):
    @extend_schema(request=DeveloperSignInApproveSerializer, responses={204: None})
    def post(self, request, code: str):
        given = DeveloperSignInApproveSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        sign_ins = DeveloperSignIns()
        organization = get_object_or_404(Organization, pk=given.validated_data['workspace'])
        sign_ins.approve(sign_ins.waiting(code), user=request.user, organization=organization)
        return Response(status=204)
