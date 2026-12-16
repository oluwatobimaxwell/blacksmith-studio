"""A project's preview.

`GET    /api/previews/{project_id}/`           what the preview page shows
`PATCH  /api/previews/{project_id}/`           its settings (managers)
`DELETE /api/previews/{project_id}/`           take it down (managers)
`POST   /api/previews/{project_id}/deploy/`    deploy the default branch, or an earlier release
`POST   /api/previews/{project_id}/stop/`      stop a deploy in flight, such as a stuck one
`POST   /api/previews/{project_id}/sleep/`     stop a live one (managers)
`GET    /api/previews/{project_id}/releases/`  recent releases
`GET    /api/previews/{project_id}/releases/{release_id}/`  one, with its build log
`GET    /api/previews/{project_id}/services/`  each service and its parameters
`GET    /api/previews/{project_id}/logs/`      the running app's output

Keyed by project, because a project with no preview yet still asks.
The build console is the project's `job-log` with `kind=preview`.
A sleeping preview wakes when somebody visits it.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status as http_status
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.billing.exceptions import BILLING_REFUSALS
from apps.projects.access import ProjectAccess
from apps.projects.models import Project
from utils.capabilities import Capabilities
from utils.query_params import bounded_int

from apps.previews.serializers import (
    PreviewDeploySerializer,
    PreviewLogsSerializer,
    PreviewReleaseDetailSerializer,
    PreviewReleaseSerializer,
    PreviewSerializer,
    PreviewServiceSerializer,
    PreviewSettingsSerializer,
)
from apps.previews.services import (
    PreviewDeploys,
    PreviewHistory,
    PreviewLifecycle,
    PreviewLogs,
    PreviewOverview,
    PreviewRemoval,
    PreviewServices,
    PreviewSettings,
)
from apps.previews.services.messages import PreviewMessages
from apps.previews.views.preview_api_view_set import PreviewApiViewSet

__all__ = ['PreviewViewSet']


class PreviewViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: PreviewSerializer})
    def retrieve(self, request: Request, pk: str | None = None) -> Response:
        return self._overview(request, self.project(request, pk))

    @extend_schema(request=PreviewSettingsSerializer, responses={200: PreviewSerializer, 404: None})
    def partial_update(self, request: Request, pk: str | None = None) -> Response:
        project = self.managed_project(request, pk)
        body = PreviewSettingsSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        PreviewSettings().update(project, auto_deploy=body.validated_data['auto_deploy'])
        return self._overview(request, project)

    @extend_schema(responses={204: None, 404: None})
    def destroy(self, request: Request, pk: str | None = None) -> Response:
        PreviewRemoval().remove(self.managed_project(request, pk))
        return Response(status=http_status.HTTP_204_NO_CONTENT)

    @extend_schema(request=PreviewDeploySerializer, responses={202: PreviewSerializer, 404: None, 409: None})
    @action(detail=True, methods=['post'])
    def deploy(self, request: Request, pk: str | None = None) -> Response:
        project = self.project(request, pk)
        body = PreviewDeploySerializer(data=request.data)
        body.is_valid(raise_exception=True)
        earlier = body.validated_data.get('release')
        try:
            if earlier:
                PreviewDeploys().redeploy(project, str(earlier), user=request.user)
            else:
                PreviewDeploys().request(project, user=request.user)
        except BILLING_REFUSALS:
            # The plan's refusal names its usage and limits: only for those
            # who manage the workspace's billing.
            if self._can_see_billing(request, project):
                raise
            return Response(
                {'code': 'restricted', 'detail': PreviewMessages.ASK_ADMINISTRATOR},
                status=http_status.HTTP_402_PAYMENT_REQUIRED,
            )
        return self._overview(request, project, status=http_status.HTTP_202_ACCEPTED)

    @extend_schema(
        request=None, responses={200: PreviewSerializer, 404: None},
        description='Stop the deploy in flight, such as one stuck starting, so another can be tried.',
    )
    @action(detail=True, methods=['post'])
    def stop(self, request: Request, pk: str | None = None) -> Response:
        project = self.project(request, pk)
        PreviewDeploys().stop(project)
        return self._overview(request, project)

    @extend_schema(request=None, responses={200: PreviewSerializer, 409: None, 503: None})
    @action(detail=True, methods=['post'])
    def sleep(self, request: Request, pk: str | None = None) -> Response:
        project = self.managed_project(request, pk)
        PreviewLifecycle().sleep_project(project)
        return self._overview(request, project)

    @extend_schema(responses={200: PreviewReleaseSerializer(many=True)})
    @action(detail=True, methods=['get'])
    def releases(self, request: Request, pk: str | None = None) -> Response:
        recent = PreviewHistory().recent(self.project(request, pk))
        return Response(PreviewReleaseSerializer(recent, many=True).data)

    @extend_schema(responses={200: PreviewReleaseDetailSerializer, 404: None})
    @action(detail=True, methods=['get'], url_path=r'releases/(?P<release_id>[0-9a-f-]+)')
    def release(self, request: Request, pk: str | None = None, release_id: str = '') -> Response:
        found = PreviewHistory().find(self.project(request, pk), release_id)
        return Response(PreviewReleaseDetailSerializer(found).data)

    @extend_schema(responses={200: PreviewServiceSerializer(many=True), 404: None, 503: None})
    @action(detail=True, methods=['get'])
    def services(self, request: Request, pk: str | None = None) -> Response:
        found = PreviewServices().list(self.project(request, pk))
        return Response(PreviewServiceSerializer(found, many=True).data)

    @extend_schema(
        parameters=[
            OpenApiParameter('service', str, enum=list(PreviewLogs.SERVICES)),
            OpenApiParameter('tail', int, enum=list(PreviewLogs.TAILS)),
        ],
        responses={200: PreviewLogsSerializer, 404: None, 503: None},
    )
    @action(detail=True, methods=['get'])
    def logs(self, request: Request, pk: str | None = None) -> Response:
        project = self.project(request, pk)
        service = request.query_params.get('service', 'api')
        tail = bounded_int(request, 'tail', default=200, maximum=max(PreviewLogs.TAILS))
        lines = PreviewLogs().read(project, service, tail=tail)
        return Response(PreviewLogsSerializer({'service': service, 'lines': lines}).data)

    @staticmethod
    def _can_see_billing(request: Request, project: Project) -> bool:
        """Whether the reader may be told why the plan stops a preview."""
        return Capabilities.for_user(request.user).allows('can_manage_billing', organization=project.organization)

    @classmethod
    def _overview(cls, request: Request, project: Project, *, status: int = http_status.HTTP_200_OK) -> Response:
        snapshot = PreviewOverview().for_project(
            project,
            can_manage=ProjectAccess.can_manage_project(request.user, project),
            can_see_billing=cls._can_see_billing(request, project),
        )
        return Response(PreviewSerializer(snapshot).data, status=status)
