"""Where the services of an environment that keep data run, across its infrastructure's servers.

`GET /api/deployments/{project_id}/environments/{id}/placements/`             each service with data, and its server
`PUT /api/deployments/{project_id}/environments/{id}/placements/{service}/`   move one to another server (the
                                                                              workspace's owners and admins)
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.views import PreviewApiViewSet
from utils.capabilities.orchestrator import Capabilities

from apps.deployments.serializers import ServicePlacementSerializer, ServicePlacementWriteSerializer
from apps.deployments.services import Environments, ServicePlacements

__all__ = ['ServicePlacementViewSet']


class ServicePlacementViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: ServicePlacementSerializer(many=True)})
    def listing(self, request: Request, project_id: str, pk: str) -> Response:
        environment = Environments.find(self._admin_project(request, project_id), pk)
        return Response(ServicePlacementSerializer(ServicePlacements().listing(environment), many=True).data)

    @extend_schema(request=ServicePlacementWriteSerializer, responses={200: ServicePlacementSerializer(many=True), 400: None})
    def place(self, request: Request, project_id: str, pk: str, service: str) -> Response:
        """Moved to the server given with its data, in the background: `moving_to` says it is under way."""
        environment = Environments.find(self._admin_project(request, project_id), pk)
        body = ServicePlacementWriteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        placements = ServicePlacements()
        placements.place(environment, service, body.validated_data['machine'])
        return Response(ServicePlacementSerializer(placements.listing(environment), many=True).data)

    def _admin_project(self, request: Request, project_id: str):
        """Its servers are the workspace's: only its owners and admins move what runs on them."""
        project = self.managed_project(request, project_id)
        if not Capabilities(request).check('can_manage_machines', organization=project.organization).state:
            raise PermissionDenied('Only the workspace owners and admins choose where its services run.')
        return project
