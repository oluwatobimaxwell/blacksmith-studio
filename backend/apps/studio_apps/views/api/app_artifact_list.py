"""`GET, POST /api/apps/<date>/artifacts/`: the artifacts of the token's project without their bodies, and making
one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.response import Response

from apps.projects.models import ProjectDocument
from apps.studio_apps.models import DataArea
from apps.studio_apps.serializers.api import (
    AppArtifactSerializer,
    AppArtifactSummarySerializer,
    AppArtifactWriteSerializer,
)
from apps.studio_apps.services.app_artifact_writer import AppArtifactWriter
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppArtifactListView']


class AppArtifactListView(AppApiView, ListAPIView):
    data_area = DataArea.ARTIFACTS
    serializer_class = AppArtifactSummarySerializer
    filterset_fields = ['format']
    queryset = ProjectDocument.objects.defer(*AppArtifactSummarySerializer.HEAVY).order_by('-updated_at')

    @extend_schema(request=AppArtifactWriteSerializer, responses={201: AppArtifactSerializer})
    def post(self, request, **kwargs):
        given = AppArtifactWriteSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        artifact = AppArtifactWriter(self.caller, request).create(given.validated_data)
        return Response(AppArtifactSerializer(artifact).data, status=201)
