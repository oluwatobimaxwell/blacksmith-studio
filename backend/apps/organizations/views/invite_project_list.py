"""`/api/organizations/<org_id>/enrollments/<enrollment_id>/projects/`: the projects a standing invite puts its invitee
on when they accept it, and adding one."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Enrollment
from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.serializers import InviteProjectAddSerializer, MemberProjectSerializer
from apps.organizations.exceptions import InviteNotPending
from apps.organizations.services import InvitedProjects
from apps.organizations.utils import MemberProjectRow
from apps.projects.models import Project


class InviteProjectListView(APIView):
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: MemberProjectSerializer(many=True)})
    def get(self, request, org_id, enrollment_id):
        enrollment = get_object_or_404(Enrollment, pk=enrollment_id, organization_id=org_id)
        rows = [MemberProjectRow.of_invite(seat) for seat in InvitedProjects().of(enrollment)]
        return Response(MemberProjectSerializer(rows, many=True).data)

    @extend_schema(request=InviteProjectAddSerializer, responses={201: MemberProjectSerializer})
    def post(self, request, org_id, enrollment_id):
        enrollment = get_object_or_404(Enrollment, pk=enrollment_id, organization_id=org_id)
        body = InviteProjectAddSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        project = get_object_or_404(Project, pk=body.validated_data['project_id'], organization_id=org_id)
        try:
            seat = InvitedProjects().add(enrollment, project)
        except InviteNotPending as exc:
            return Response({'detail': str(exc), 'code': 'invite_not_pending'}, status=400)
        return Response(MemberProjectSerializer(MemberProjectRow.of_invite(seat)).data, status=201)
