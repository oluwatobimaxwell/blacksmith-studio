"""A workspace's sandboxes, for its settings: how many of its machines are in use, and freeing one.

`GET /api/tasks/workspaces/{org_id}/sandboxes`
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageMachinesPermission
from apps.sprints.serializers.project_sandboxes import ProjectSandboxesSerializer
from apps.sprints.services.sandboxes import ProjectSandboxes

__all__ = ['WorkspaceSandboxesView']


class WorkspaceSandboxesView(APIView):
    """Whoever manages the workspace's machines sees every sandbox of its projects; each is freed through its own
    project, as the chat's drawer frees it."""

    permission_classes = [IsAuthenticated, CanManageMachinesPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: ProjectSandboxesSerializer}, operation_id='tasks_workspaces_sandboxes_list')
    def get(self, request: Request, org_id: str) -> Response:
        # The permission has already refused a workspace that is not there.
        snapshot = ProjectSandboxes().workspace(user=request.user, organization_id=org_id)
        return Response(ProjectSandboxesSerializer(snapshot).data)
