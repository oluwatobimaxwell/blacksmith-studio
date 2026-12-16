"""An environment's variables. Managers only. Changing or removing one is the preview endpoint's
(`/api/previews/{project_id}/variables/{id}/`), which takes any of the project's variables.

`GET  /api/deployments/{project_id}/environments/{id}/variables/`          shared ones, its own, and whether it
                                                                            needs deploying again
`POST /api/deployments/{project_id}/environments/{id}/variables/`          add one, shared or its own
`POST /api/deployments/{project_id}/environments/{id}/variables/import/`   add or update from `.env` text
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.enums import VariableTarget
from apps.previews.serializers import PreviewVariableImportResultSerializer, PreviewVariableSerializer
from apps.previews.services import PreviewVariables
from apps.previews.views import PreviewApiViewSet

from apps.deployments.serializers import (
    EnvironmentVariableImportSerializer,
    EnvironmentVariableListingSerializer,
    EnvironmentVariableWriteSerializer,
)
from apps.deployments.services import EnvironmentVariables, Environments

__all__ = ['EnvironmentVariableViewSet']


class EnvironmentVariableViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: EnvironmentVariableListingSerializer})
    def listing(self, request: Request, project_id: str, pk: str) -> Response:
        environment = Environments.find(self.managed_project(request, project_id), pk)
        return Response(EnvironmentVariableListingSerializer(EnvironmentVariables().listing(environment)).data)

    @extend_schema(request=EnvironmentVariableWriteSerializer, responses={201: PreviewVariableSerializer, 400: None})
    def create(self, request: Request, project_id: str, pk: str) -> Response:
        project = self.managed_project(request, project_id)
        environment = Environments.find(project, pk)
        body = EnvironmentVariableWriteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        shared = body.validated_data.pop('shared')
        variable = PreviewVariables().create(
            project, target=VariableTarget.COMPOSE, environment=None if shared else environment,
            user=request.user, **body.validated_data,
        )
        return Response(PreviewVariableSerializer(variable).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(request=EnvironmentVariableImportSerializer, responses={200: PreviewVariableImportResultSerializer, 400: None})
    def import_env(self, request: Request, project_id: str, pk: str) -> Response:
        project = self.managed_project(request, project_id)
        environment = Environments.find(project, pk)
        body = EnvironmentVariableImportSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        shared = body.validated_data.pop('shared')
        result = PreviewVariables().import_text(
            project, target=VariableTarget.COMPOSE, environment=None if shared else environment,
            user=request.user, **body.validated_data,
        )
        return Response(PreviewVariableImportResultSerializer(result).data)
