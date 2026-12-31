"""A project's sandboxes, to free one when a chat waits for a machine.

`GET /api/tasks/projects/{project_id}/sandboxes?scope=project|others|workspace`
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.serializers.project_sandboxes import ProjectSandboxesSerializer
from apps.sprints.serializers.project_sandboxes_query import ProjectSandboxesQuerySerializer
from apps.sprints.services.sandboxes import ProjectSandboxes

__all__ = ['ProjectSandboxesView']


class ProjectSandboxesView(APIView):
    """Anyone on the project sees its sandboxes, and with `scope` those of the workspace's other projects they can
    open; each says whether the reader may free it."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[ProjectSandboxesQuerySerializer],
        responses={200: ProjectSandboxesSerializer},
        operation_id='tasks_projects_sandboxes_list',
    )
    def get(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        asked = ProjectSandboxesQuerySerializer(data=request.query_params)
        asked.is_valid(raise_exception=True)
        snapshot = ProjectSandboxes().snapshot(user=request.user, project=project, **asked.validated_data)
        return Response(ProjectSandboxesSerializer(snapshot).data)
