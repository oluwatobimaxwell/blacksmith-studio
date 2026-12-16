"""A project's backlog: `GET /sprints/backlog/?project_id=`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.sprints.serializers import SprintSerializer
from apps.sprints.services import ProjectBacklog


class SprintBacklogMixin:
    """For `SprintViewSet`. Anyone on the project, as its sprints are."""

    @extend_schema(
        parameters=[OpenApiParameter('project_id', str, OpenApiParameter.QUERY, required=True)],
        responses={200: SprintSerializer},
    )
    @action(detail=False, methods=['get'], url_path='backlog')
    def backlog(self, request: Request) -> Response:
        """The project's backlog, made the first time it is asked for."""
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        project = get_object_or_404(ProjectAccess.projects_for(request.user), pk=project_id)
        backlog = ProjectBacklog().for_project(project)
        return Response(SprintSerializer(backlog, context=self.get_serializer_context()).data)
