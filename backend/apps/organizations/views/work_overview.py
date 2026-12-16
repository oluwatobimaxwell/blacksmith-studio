"""`GET /api/organizations/<org_id>/work-overview/` — the workspace's work and infrastructure, for anyone in it."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from utils.capabilities import Capabilities

from apps.organizations.models import Organization
from apps.organizations.serializers import WorkOverviewSerializer
from apps.organizations.services import WorkOverview


class WorkOverviewView(APIView):
    """Anyone who manages or is enrolled in the workspace; everybody else gets a 404, as for one that does not exist.
    Someone who can run its projects sees all of them; anyone else, the ones they are on."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: WorkOverviewSerializer})
    def get(self, request, org_id):
        organization = get_object_or_404(Organization.objects.where_user_belongs(request.user), pk=org_id)
        sees_all = Capabilities(request).allows('can_manage_team_projects', organization=organization)
        overview = WorkOverview().build(request.user, organization, sees_all=sees_all)
        return Response(WorkOverviewSerializer(overview).data)
