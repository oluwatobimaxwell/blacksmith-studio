"""How many of a workspace's previews are live, for its plan card."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.permissions import IsOrgManagerAnyRole
from apps.organizations.models import Organization

from apps.previews.serializers import PreviewUsageSerializer
from apps.previews.services import PreviewUsage

__all__ = ['PreviewUsageView']


class PreviewUsageView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: PreviewUsageSerializer})
    def get(self, request, org_id):
        organization = get_object_or_404(Organization, pk=org_id)
        return Response(PreviewUsageSerializer(PreviewUsage.for_organization(organization)).data)
