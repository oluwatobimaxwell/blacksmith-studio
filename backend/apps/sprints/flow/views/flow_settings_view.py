from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.flow.serializers import FlowSettingsSerializer
from apps.sprints.flow.services import FlowSettingsService
from apps.sprints.utils.mutation_attempt import MutationAttempt


class FlowSettingsView(APIView):
    """`GET /flow/{project_id}/settings/` for anyone on the project; `PATCH` for somebody who manages its sprints."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FlowSettingsSerializer}, operation_id='flow_settings_retrieve')
    def get(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        return Response(FlowSettingsSerializer(FlowSettingsService.of(project)).data)

    @extend_schema(
        request=FlowSettingsSerializer, responses={200: FlowSettingsSerializer}, operation_id='flow_settings_update'
    )
    def patch(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        body = FlowSettingsSerializer(data=request.data, partial=True)
        body.is_valid(raise_exception=True)
        settings = MutationAttempt.run(
            lambda: FlowSettingsService().update(user=request.user, project=project, **body.validated_data)
        )
        return Response(FlowSettingsSerializer(settings).data)
