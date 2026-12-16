"""`POST /api/projects/<project_id>/security/findings/mute/`: mute findings judged not a problem, or open them again."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.security.serializers import MuteFindingsSerializer
from apps.security.services import FindingTriage

__all__ = ['SecurityFindingsMuteView']


class SecurityFindingsMuteView(APIView):
    """Whoever can manage the project."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=MuteFindingsSerializer, responses={204: None})
    def post(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        ProjectAccess.require_can_manage_project(request.user, project)
        given = MuteFindingsSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        FindingTriage.set_muted(project, data['finding_ids'], data['muted'], data.get('note', ''))
        return Response(status=status.HTTP_204_NO_CONTENT)
