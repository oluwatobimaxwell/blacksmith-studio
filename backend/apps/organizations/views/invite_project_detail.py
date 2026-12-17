"""`DELETE /api/organizations/<org_id>/enrollments/<enrollment_id>/projects/<project_id>/`: a standing invite no
longer puts its invitee on that project."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Enrollment
from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.exceptions import InviteNotPending
from apps.organizations.services import InvitedProjects


class InviteProjectDetailView(APIView):
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, enrollment_id, project_id):
        enrollment = get_object_or_404(Enrollment, pk=enrollment_id, organization_id=org_id)
        try:
            InvitedProjects().remove(enrollment, project_id)
        except InviteNotPending as exc:
            return Response({'detail': exc.said, 'code': 'invite_not_pending'}, status=400)
        return Response(status=204)
