"""Unified project team roster.

`GET /api/ai/teammates/?project_id=<uuid>` returns every teammate on the
project — AI agents and human members — in one flat list, each tagged
with `kind`. Mirrors the `?project_id=` scoping the agents endpoint uses;
lives here (not under `projects/`) so the agent DM/team serialization it
reuses stays co-located and `projects` keeps no import-time dep on `ai`.
"""

from __future__ import annotations

from django.core.exceptions import ValidationError as DjangoValidationError
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.projects.models import Project

from apps.ai.serializers import TeammateSerializer
from apps.ai.services.project_team_service import ProjectTeamService


class TeammatesView(APIView):
    permission_classes = [IsAuthenticated]
    team_service = ProjectTeamService()

    @extend_schema(
        operation_id='ai_teammates_list',
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='The project whose team to return.',
                required=True,
            ),
        ],
        responses={200: TeammateSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError(
                {'project_id': 'This query parameter is required.'},
            )
        try:
            project = ProjectAccess.get_project(request.user, project_id)
        except (Project.DoesNotExist, DjangoValidationError, ValueError):
            raise NotFound(
                'No such project, or you are not a member of it.',
            )
        rows = self.team_service.list_teammates(
            request=request, project=project,
        )
        return Response(rows)
