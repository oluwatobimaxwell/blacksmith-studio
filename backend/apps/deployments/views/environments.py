"""A project's environments on its workspace's server, and their deploys.

`GET  /api/deployments/{project_id}/environments/`                            its environments
`POST /api/deployments/{project_id}/environments/{id}/deploy/`               deploy one (managers): its branch's newest
                                                                             commit, or `commit_sha` to deploy one again
`GET  /api/deployments/{project_id}/environments/{id}/deployments/`          its newest deploys
`GET  /api/deployments/{project_id}/deployments/{id}/`                       one deploy, with its log
`GET  /api/deployments/{project_id}/deployments/{id}/runtime/?after=`        the deploy being served as it runs: its
                                                                             containers, and its log lines after `after`
`POST /api/deployments/{project_id}/deployments/{id}/stop/`                  stop one still running (managers)
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.views import PreviewApiViewSet
from apps.deployments.serializers import (
    DeploymentDetailSerializer, DeploymentRuntimeSerializer, DeploymentSerializer, EnvironmentDeploySerializer, EnvironmentSerializer,
    LogAfterQuerySerializer,
)
from apps.deployments.services import DeploymentContainers, Deployments, EnvironmentDeploys, Environments, RuntimeLogs

__all__ = ['EnvironmentViewSet']


class EnvironmentViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: EnvironmentSerializer(many=True)})
    def list(self, request: Request, project_id: str) -> Response:
        project = self.project(request, project_id)
        return Response(EnvironmentSerializer(Environments.of(project), many=True).data)

    @extend_schema(request=EnvironmentDeploySerializer, responses={201: DeploymentSerializer, 400: None, 409: None})
    def deploy(self, request: Request, project_id: str, pk: str) -> Response:
        environment = Environments.find(self.managed_project(request, project_id), pk)
        body = EnvironmentDeploySerializer(data=request.data)
        body.is_valid(raise_exception=True)
        deployment = EnvironmentDeploys().deploy(environment, user=request.user, commit_sha=body.validated_data.get('commit_sha', ''))
        return Response(DeploymentSerializer(deployment).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(responses={200: DeploymentSerializer(many=True)})
    def deployments(self, request: Request, project_id: str, pk: str) -> Response:
        environment = Environments.find(self.project(request, project_id), pk)
        return Response(DeploymentSerializer(Deployments.history([environment]), many=True).data)

    @extend_schema(parameters=[LogAfterQuerySerializer], responses={200: DeploymentDetailSerializer, 404: None})
    def deployment(self, request: Request, project_id: str, deployment_id: str) -> Response:
        """With its build log after `after` characters only, and the cursor to ask after next."""
        query = LogAfterQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        found = Deployments.find_with_log_after(self.project(request, project_id), deployment_id, query.validated_data['after'])
        return Response(DeploymentDetailSerializer(found).data)

    @extend_schema(parameters=[LogAfterQuerySerializer], responses={200: DeploymentRuntimeSerializer, 400: None})
    def runtime(self, request: Request, project_id: str, deployment_id: str) -> Response:
        query = LogAfterQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        deployment = Deployments.live(Deployments.find(self.project(request, project_id), deployment_id))
        logs = RuntimeLogs.read(deployment, query.validated_data['after'])
        return Response(DeploymentRuntimeSerializer({
            'containers': DeploymentContainers.of(deployment), **DeploymentContainers.server(deployment), **logs,
        }).data)

    @extend_schema(request=None, responses={200: DeploymentDetailSerializer, 400: None, 404: None})
    def stop_deployment(self, request: Request, project_id: str, deployment_id: str) -> Response:
        found = Deployments.find(self.managed_project(request, project_id), deployment_id)
        return Response(DeploymentDetailSerializer(Deployments.stop(found, user=request.user)).data)
