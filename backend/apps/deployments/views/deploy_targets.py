"""The environments a project's people make: each named and typed, where it deploys, what it overrides there, and its
variables. Managers only.

`GET    /api/deployments/{project_id}/targets/`                       every one, oldest first
`POST   /api/deployments/{project_id}/targets/`                       add one: its name and type
`PATCH  /api/deployments/{project_id}/targets/{id}/`                  rename it, retype it, or point it at an
                                                                      infrastructure (none to deploy nowhere)
`DELETE /api/deployments/{project_id}/targets/{id}/`                  remove it, with its overrides and variables
`PATCH  /api/deployments/{project_id}/targets/{id}/overrides/`        set overrides; one given as null goes back to the
                                                                      project's default
`GET    /api/deployments/{project_id}/targets/{id}/variables/`        the shared ones and its own
`POST   /api/deployments/{project_id}/targets/{id}/variables/`        add one, shared or its own; changing or removing
                                                                      one is the preview endpoint's
`POST   /api/deployments/{project_id}/targets/{id}/variables/import/` add or update from `.env` text
`GET    /api/deployments/{project_id}/targets/{id}/variables/resolved/` those with references, as its deploys would
                                                                      write them
`GET    /api/deployments/{project_id}/targets/{id}/deployments/`      its newest deploys, and those it serves now
`POST   /api/deployments/{project_id}/targets/{id}/deploy/`           deploy its branch's newest commit
`GET    /api/deployments/{project_id}/targets/{id}/metrics/`          how it delivered over `?date_from=&date_to=`,
                                                                      the last 30 days when none are given
"""

from __future__ import annotations

from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.previews.serializers import PreviewVariableImportResultSerializer, PreviewVariableSerializer
from apps.previews.views import PreviewApiViewSet
from utils.date_window import DateWindowParamsSerializer
from utils.time_buckets import window_bounds

from apps.deployments.models import DeployTarget
from apps.deployments.serializers import (
    DeployFiguresSerializer, DeploymentSerializer, DeployOptionsSerializer, ResolvedVariablesSerializer, DeployTargetChangeSerializer, DeployTargetCreateSerializer, DeployTargetSerializer, TargetOverridesSerializer,
    TargetDeployListingSerializer, TargetVariableImportSerializer, TargetVariableListingSerializer, TargetVariableWriteSerializer,
)
from apps.deployments.services import (
    DeployMetrics,
    DeploySetups,
    DeployTargets,
    EnvironmentRemoval,
    TargetDeploys,
    TargetRedeploys,
    TargetVariablePreview,
    TargetVariables,
)

__all__ = ['DeployTargetViewSet']


class DeployTargetViewSet(PreviewApiViewSet):
    @extend_schema(responses={200: DeployTargetSerializer(many=True)})
    def listing(self, request: Request, project_id: str) -> Response:
        setup = DeploySetups.of(self.managed_project(request, project_id))
        return Response(DeployTargetSerializer(DeployTargets.listed(setup), many=True, context={'request': request}).data)

    @extend_schema(request=DeployTargetCreateSerializer, responses={201: DeployTargetSerializer, 400: None})
    def create(self, request: Request, project_id: str) -> Response:
        setup = DeploySetups.of(self.managed_project(request, project_id))
        body = DeployTargetCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        target = DeployTargets.create(setup, **body.validated_data)
        return Response(DeployTargetSerializer(target).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(request=DeployTargetChangeSerializer, responses={200: DeployTargetSerializer, 400: None})
    def change(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        body = DeployTargetChangeSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        changes = dict(body.validated_data)
        if 'infrastructure' in changes:
            DeploySetups.aim(target, changes.pop('infrastructure'))
        if changes:
            DeployTargets.change(target, **changes)
        return Response(DeployTargetSerializer(target).data)

    @extend_schema(responses={204: None, 400: None})
    def remove(self, request: Request, project_id: str, target_id: str) -> Response:
        """Gone with its configuration and variables, and its servers when nothing else deploys to them."""
        target = self._target(request, project_id, target_id)
        EnvironmentRemoval().remove(target, can_manage_machines=EnvironmentRemoval.may_remove_servers(request, target))
        return Response(status=http_status.HTTP_204_NO_CONTENT)

    @extend_schema(request=TargetOverridesSerializer, responses={200: DeployTargetSerializer, 400: None})
    def overrides(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        body = TargetOverridesSerializer(data=request.data, partial=True)
        body.is_valid(raise_exception=True)
        return Response(DeployTargetSerializer(DeployTargets.override(target, dict(request.data))).data)

    @extend_schema(request=None, responses={200: DeploymentSerializer(many=True), 400: None})
    def redeploy(self, request: Request, project_id: str, target_id: str) -> Response:
        """What it deploys to deployed again, where it runs what it was before a setting changed: the deploys started."""
        target = self._target(request, project_id, target_id)
        return Response(DeploymentSerializer(TargetRedeploys().redeploy(target, user=request.user), many=True).data)

    @extend_schema(responses={200: TargetDeployListingSerializer})
    def deployments(self, request: Request, project_id: str, target_id: str) -> Response:
        return Response(TargetDeployListingSerializer(TargetDeploys(self._target(request, project_id, target_id)).listing()).data)

    @extend_schema(parameters=[DateWindowParamsSerializer], responses={200: DeployFiguresSerializer})
    def metrics(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        params = DateWindowParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        start, end = window_bounds(params.validated_data['date_from'], params.validated_data['date_to'])
        return Response(DeployFiguresSerializer(DeployMetrics.of(TargetDeploys(target).environments(), start, end)).data)

    @extend_schema(request=DeployOptionsSerializer, responses={201: DeploymentSerializer, 400: None})
    def deploy(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        body = DeployOptionsSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        deployment = TargetDeploys(target).deploy(user=request.user, rebuild=body.validated_data['rebuild'])
        return Response(DeploymentSerializer(deployment).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(responses={200: TargetVariableListingSerializer})
    def variables(self, request: Request, project_id: str, target_id: str) -> Response:
        return Response(TargetVariableListingSerializer(TargetVariables(self._target(request, project_id, target_id)).listing()).data)

    @extend_schema(responses={200: ResolvedVariablesSerializer})
    def resolved_variables(self, request: Request, project_id: str, target_id: str) -> Response:
        resolved = TargetVariablePreview(self._target(request, project_id, target_id)).resolved()
        return Response(ResolvedVariablesSerializer({'variables': resolved}).data)

    @extend_schema(request=TargetVariableWriteSerializer, responses={201: PreviewVariableSerializer, 400: None})
    def create_variable(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        body = TargetVariableWriteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        variable = TargetVariables(target).create(user=request.user, **body.validated_data)
        return Response(PreviewVariableSerializer(variable).data, status=http_status.HTTP_201_CREATED)

    @extend_schema(request=TargetVariableImportSerializer, responses={200: PreviewVariableImportResultSerializer, 400: None})
    def import_variables(self, request: Request, project_id: str, target_id: str) -> Response:
        target = self._target(request, project_id, target_id)
        body = TargetVariableImportSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return Response(PreviewVariableImportResultSerializer(TargetVariables(target).import_text(user=request.user, **body.validated_data)).data)

    def _target(self, request: Request, project_id: str, target_id: str) -> DeployTarget:
        target = DeployTargets.find(DeploySetups.of(self.managed_project(request, project_id)), target_id)
        if target is None:
            raise Http404
        return target
