"""`GET, PATCH /api/apps/<date>/artifacts/<id>/`: one artifact of the token's project, and changing it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import RetrieveAPIView
from rest_framework.response import Response

from apps.projects.models import ProjectDocument
from apps.studio_apps.models import DataArea
from apps.studio_apps.serializers.api import AppArtifactSerializer, AppArtifactWriteSerializer
from apps.studio_apps.services.app_artifact_writer import AppArtifactWriter
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppArtifactDetailView']


class AppArtifactDetailView(AppApiView, RetrieveAPIView):
    data_area = DataArea.ARTIFACTS
    serializer_class = AppArtifactSerializer
    queryset = ProjectDocument.objects.all()

    @extend_schema(request=AppArtifactWriteSerializer, responses={200: AppArtifactSerializer})
    def patch(self, request, pk, **kwargs):
        given = AppArtifactWriteSerializer(data=request.data, partial=True)
        given.is_valid(raise_exception=True)
        artifact = AppArtifactWriter(self.caller, request).update(self.get_object(), given.validated_data)
        return Response(AppArtifactSerializer(artifact).data)
