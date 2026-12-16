"""`/api/projects/{project_id}/briefing/`: the EM's briefing on the project, and asking for a fresh one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.projects.serializers import ProjectBriefingStateSerializer
from apps.projects.services import ProjectBriefingService

__all__ = ['ProjectBriefingRefreshView', 'ProjectBriefingView']


class ProjectBriefingView(APIView):
    """The newest briefing, whether it has gone stale, and whether a fresh one is on its way."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={200: ProjectBriefingStateSerializer})
    def get(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        return Response(ProjectBriefingStateSerializer(ProjectBriefingService().state(project)).data)


class ProjectBriefingRefreshView(APIView):
    """Queue a fresh briefing on the caller's credits. Asking while one is being written changes nothing."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={202: ProjectBriefingStateSerializer})
    def post(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        service = ProjectBriefingService()
        service.request_refresh(project=project, user=request.user)
        return Response(ProjectBriefingStateSerializer(service.state(project)).data, status=202)
