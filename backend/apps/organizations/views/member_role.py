"""A team member's role: `POST /organizations/<org>/members/<member_id>/role/`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Enrollment
from apps.organizations.permissions import CanManageManagersPermission
from apps.organizations.serializers import EnrollmentSerializer, MemberRoleInputSerializer
from apps.organizations.services import TeamRoles


class MemberRoleView(APIView):
    """Owners and admins; only the owner makes or unmakes an admin (`TeamRoles`). A refusal is a 400 saying why."""

    permission_classes = [IsAuthenticated, CanManageManagersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(request=MemberRoleInputSerializer, responses={200: EnrollmentSerializer})
    def post(self, request, org_id, member_id):
        member = get_object_or_404(Enrollment.objects.select_related('organization', 'user'), pk=member_id, organization_id=org_id)
        body = MemberRoleInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        TeamRoles().change(member=member, role=body.validated_data['role'], actor=request.user)
        return Response(EnrollmentSerializer(member).data)
