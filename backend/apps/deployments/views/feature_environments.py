"""A branch on the project's feature environment, deployed on request.

`GET  /api/deployments/{project_id}/branches/?branch=`  what the person asking may do with it
`POST /api/deployments/{project_id}/branches/deploy/`   deploy `{branch, copy_data}`: for the owner of a ticket or a
                                                        project session on it, or whoever manages the project
`POST /api/deployments/{project_id}/branches/take-down/` take `{branch}` down with its data, for the same people
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.views import PreviewApiViewSet
from apps.sprints.services.tasks.branch_ownership import BranchOwnership

from apps.deployments.serializers import (
    BranchAccessQuerySerializer,
    BranchAccessSerializer,
    DeploymentSerializer,
    EnvironmentSerializer,
    FeatureBranchSerializer,
    FeatureDeploySerializer,
)
from apps.deployments.services import FeatureEnvironments

__all__ = ['FeatureEnvironmentViewSet']


class FeatureEnvironmentViewSet(PreviewApiViewSet):
    @extend_schema(parameters=[BranchAccessQuerySerializer], responses={200: BranchAccessSerializer})
    def access(self, request: Request, project_id: str) -> Response:
        project = self.project(request, project_id)
        query = BranchAccessQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        branch = query.validated_data['branch'].strip()
        return Response(BranchAccessSerializer({'branch': branch, 'can_deploy': BranchOwnership.may_decide(request.user, project, branch)}).data)

    @extend_schema(request=FeatureDeploySerializer, responses={201: DeploymentSerializer, 400: None, 403: None})
    def deploy(self, request: Request, project_id: str) -> Response:
        project = self.project(request, project_id)
        body = FeatureDeploySerializer(data=request.data)
        body.is_valid(raise_exception=True)
        branch = body.validated_data['branch'].strip()
        BranchOwnership.require(request.user, project, branch)
        deployment = FeatureEnvironments.deploy(
            project, branch, user=request.user, copy_data=body.validated_data['copy_data'], rebuild=body.validated_data['rebuild'],
        )
        return Response(DeploymentSerializer(deployment).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(request=FeatureBranchSerializer, responses={200: EnvironmentSerializer, 400: None, 403: None})
    def take_down(self, request: Request, project_id: str) -> Response:
        project = self.project(request, project_id)
        body = FeatureBranchSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        branch = body.validated_data['branch'].strip()
        BranchOwnership.require(request.user, project, branch)
        taken = FeatureEnvironments.take_down(FeatureEnvironments.for_branch(project, branch), user=request.user)
        return Response(EnvironmentSerializer(taken).data)
