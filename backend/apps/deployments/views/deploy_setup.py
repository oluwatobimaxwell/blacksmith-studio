"""How a project deploys to its workspace's servers.

`GET   /api/deployments/{project_id}/setup/`   the setup, the infrastructures it can pick, and whether you may change it
`PATCH /api/deployments/{project_id}/setup/`   change it (managers)
`GET   /api/deployments/{project_id}/setup/compose-services/?file=compose.yml`   the services that file defines, each
       with the port it says it listens on (managers)
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.machines.services import Infrastructures
from apps.previews.views import PreviewApiViewSet
from apps.projects.access import ProjectAccess
from utils.capabilities.orchestrator import Capabilities

from apps.deployments.serializers import ComposeServiceSerializer, DeploySetupSerializer, DeploySetupUpdateSerializer
from apps.deployments.services import ComposeServices, DeploySetups

__all__ = ['DeploySetupViewSet']


class DeploySetupViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: DeploySetupSerializer})
    def retrieve(self, request: Request, project_id: str) -> Response:
        project = self.project(request, project_id)
        return self._answer(request, project, DeploySetups.of(project))

    @extend_schema(request=DeploySetupUpdateSerializer, responses={200: DeploySetupSerializer, 400: None})
    def partial_update(self, request: Request, project_id: str) -> Response:
        project = self.managed_project(request, project_id)
        body = DeploySetupUpdateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return self._answer(request, project, DeploySetups().update(project, **body.validated_data))

    @extend_schema(
        parameters=[
            OpenApiParameter('file', str, required=True, description='The Compose file, a path in the repository.'),
            OpenApiParameter('branch', str, required=False, description='The branch to read it on; the default branch when omitted.'),
        ],
        responses={200: ComposeServiceSerializer(many=True), 400: None},
    )
    def compose_services(self, request: Request, project_id: str) -> Response:
        project = self.managed_project(request, project_id)
        params = request.query_params
        services = ComposeServices().read_with_addresses(project, params.get('file', ''), params.get('branch', '').strip())
        return Response(ComposeServiceSerializer(services, many=True).data)

    @staticmethod
    def _answer(request: Request, project, setup) -> Response:
        context = {
            'infrastructures': Infrastructures.allowed(project),
            'can_manage': ProjectAccess.can_manage_project(request.user, project),
            'can_link_machines': Capabilities(request).check('can_manage_machines', organization=project.organization).state,
        }
        return Response(DeploySetupSerializer(setup, context=context).data)
