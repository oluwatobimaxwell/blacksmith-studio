"""`GET /api/organizations/<org_id>/summary/` — a workspace at a
glance, for any of its managers."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization
from apps.organizations.permissions import IsOrgManager
from apps.organizations.serializers.workspace_summary import WorkspaceSummarySerializer
from apps.organizations.services import WorkspaceSummaryService


class WorkspaceSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManager]

    @extend_schema(responses={200: WorkspaceSummarySerializer})
    def get(self, request, org_id):
        organization = get_object_or_404(Organization, pk=org_id)
        summary = WorkspaceSummaryService().for_organization(organization)
        return Response(WorkspaceSummarySerializer(summary).data)
