"""Freeing one of a project's sandboxes.

`POST /api/tasks/projects/{project_id}/sandboxes/{sandbox_id}/free`
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.serializers.sandbox_free import SandboxFreeInputSerializer
from apps.sprints.serializers.sandbox_freed import SandboxFreedSerializer
from apps.sprints.services.sandboxes import SandboxFreeing
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request

__all__ = ['SandboxFreeView']


class SandboxFreeView(APIView):
    """Someone who manages the project, or whose chat or ticket it runs: frees it now when nothing works in it, and
    with `stop_turn` stops the agent's turn in it first. 400 with why when they may not."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=SandboxFreeInputSerializer,
        responses={200: SandboxFreedSerializer},
        operation_id='tasks_projects_sandboxes_free',
    )
    def post(self, request: Request, project_id: str, sandbox_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        asked = SandboxFreeInputSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        outcome = MutationAttempt.run(lambda: SandboxFreeing().free(
            actor=_actor_from_request(request), project=project, sandbox_id=sandbox_id, **asked.validated_data,
        ))
        return Response(SandboxFreedSerializer({'outcome': outcome}).data)
