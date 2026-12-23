from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.flow.serializers import FlowBoardSerializer
from apps.sprints.flow.services import FlowBoard, FlowMode


class FlowBoardView(APIView):
    """`GET /flow/{project_id}/`: a Flow project's board besides its tickets. Anyone on the project."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FlowBoardSerializer}, operation_id='flow_board_retrieve')
    def get(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        if not FlowMode.applies(project):
            raise NotFound('This project does not run on Flow.')
        return Response(FlowBoardSerializer(FlowBoard().read(project)).data)
