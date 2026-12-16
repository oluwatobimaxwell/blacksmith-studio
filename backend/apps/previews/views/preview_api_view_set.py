"""What every preview endpoint shares: who may ask, and how a refusal reads."""

from __future__ import annotations

import logging

from rest_framework import status as http_status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from apps.projects.access import ProjectAccess
from apps.projects.models import Project

from apps.previews.services import PreviewError, PreviewHostError, PreviewMessages, PreviewVariableInvalid

logger = logging.getLogger(__name__)

__all__ = ['PreviewApiViewSet']


class PreviewApiViewSet(ViewSet):
    permission_classes = [IsAuthenticated]

    def handle_exception(self, exc: Exception) -> Response:
        if isinstance(exc, PreviewVariableInvalid):
            return Response({exc.field: [str(exc)]}, status=exc.status)
        if isinstance(exc, PreviewError):
            return Response({'detail': str(exc)}, status=exc.status)
        if isinstance(exc, PreviewHostError):
            logger.warning('previews: host refused: %s', exc.reason)
            return Response({'detail': PreviewMessages.HOST_DOWN}, status=http_status.HTTP_503_SERVICE_UNAVAILABLE)
        return super().handle_exception(exc)

    @staticmethod
    def project(request: Request, project_id: str | None) -> Project:
        return ProjectAccess.require_project(request.user, project_id)

    @classmethod
    def managed_project(cls, request: Request, project_id: str | None) -> Project:
        project = cls.project(request, project_id)
        ProjectAccess.require_can_manage_project(request.user, project)
        return project
