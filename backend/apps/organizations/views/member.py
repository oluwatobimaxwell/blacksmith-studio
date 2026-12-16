"""`GET /api/organizations/<org_id>/members/<user_id>/projects/`: one member's projects, for whoever may manage
members."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.serializers import MemberProjectSerializer
from apps.organizations.services import MemberInsightError, MemberInsightService
from apps.organizations.utils import MemberInsightResponse, MemberProjectRow


class MemberProjectsView(APIView):
    """GET the projects this member is on in this org — owned, or
    joined as an active member of a team project. Each row carries the
    optional org-project linkage when the project is on one of
    THIS org's teams."""

    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: MemberProjectSerializer(many=True)})
    def get(self, request, org_id, user_id):
        try:
            rows = MemberInsightService().list_member_projects(
                org_id=org_id, target_user_id=user_id,
            )
        except MemberInsightError as exc:
            return MemberInsightResponse.of(exc)
        payload = [MemberProjectRow.of_member(r) for r in rows]
        return Response(
            MemberProjectSerializer(payload, many=True).data,
        )
