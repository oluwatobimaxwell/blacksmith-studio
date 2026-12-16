"""A project's preview environment variables. Managers only.

`GET    /api/previews/{project_id}/variables/`         the list, and what the preview keeps
`POST   /api/previews/{project_id}/variables/`         add one
`POST   /api/previews/{project_id}/variables/import/`  add or update from `.env` text
`PATCH  /api/previews/{project_id}/variables/{id}/`    change its value or sensitivity
`DELETE /api/previews/{project_id}/variables/{id}/`    remove it

Changes apply on the next deploy.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.serializers import (
    PreviewVariableImportResultSerializer,
    PreviewVariableImportSerializer,
    PreviewVariableListingSerializer,
    PreviewVariableSerializer,
    PreviewVariableUpdateSerializer,
    PreviewVariableWriteSerializer,
)
from apps.previews.services import PreviewVariables
from apps.previews.views.preview_api_view_set import PreviewApiViewSet

__all__ = ['PreviewVariableViewSet']


class PreviewVariableViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: PreviewVariableListingSerializer})
    def listing(self, request: Request, project_id: str) -> Response:
        project = self.managed_project(request, project_id)
        return Response(PreviewVariableListingSerializer(PreviewVariables().list(project)).data)

    @extend_schema(request=PreviewVariableWriteSerializer, responses={201: PreviewVariableSerializer, 400: None})
    def create(self, request: Request, project_id: str) -> Response:
        project = self.managed_project(request, project_id)
        body = PreviewVariableWriteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        variable = PreviewVariables().create(project, user=request.user, **body.validated_data)
        return Response(PreviewVariableSerializer(variable).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(request=PreviewVariableUpdateSerializer, responses={200: PreviewVariableSerializer, 400: None, 404: None})
    def partial_update(self, request: Request, project_id: str, pk: str) -> Response:
        project = self.managed_project(request, project_id)
        body = PreviewVariableUpdateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        variable = PreviewVariables().update(project, pk, user=request.user, **body.validated_data)
        return Response(PreviewVariableSerializer(variable).data)

    @extend_schema(responses={204: None, 404: None})
    def destroy(self, request: Request, project_id: str, pk: str) -> Response:
        PreviewVariables().delete(self.managed_project(request, project_id), pk)
        return Response(status=http_status.HTTP_204_NO_CONTENT)

    @extend_schema(request=PreviewVariableImportSerializer, responses={200: PreviewVariableImportResultSerializer, 400: None})
    def import_env(self, request: Request, project_id: str) -> Response:
        project = self.managed_project(request, project_id)
        body = PreviewVariableImportSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        result = PreviewVariables().import_text(project, user=request.user, **body.validated_data)
        return Response(PreviewVariableImportResultSerializer(result).data)
