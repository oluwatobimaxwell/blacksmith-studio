"""Asking the agent from inside an artifact, in a chat nobody sees: `POST /project-sessions/artifact/`, and stopping
it there: `POST /project-sessions/artifact/stop/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess
from apps.projects.models import ProjectDocument
from apps.sprints.serializers import TaskMessageSerializer
from apps.sprints.serializers.artifact_ask_input import ArtifactAskInputSerializer
from apps.sprints.serializers.artifact_stop_input import ArtifactStopInputSerializer
from apps.sprints.services.chats.artifact_chats import ArtifactChats
from apps.sprints.services.exceptions import TaskMutationError


class SessionArtifactAskMixin:
    """For `ProjectSessionViewSet`. Sent in the person's own chat for the artifact, started on their first ask."""

    @extend_schema(request=ArtifactAskInputSerializer, responses={201: TaskMessageSerializer})
    @action(detail=False, methods=['post'], url_path='artifact', pagination_class=None, filter_backends=[])
    def artifact(self, request: Request) -> Response:
        asked = ArtifactAskInputSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        document = self._artifact(request, asked.validated_data['document'])
        try:
            message = ArtifactChats().ask(document, request.user, asked.validated_data['body'])
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskMessageSerializer(message, context={'request': request}).data, status=201)

    @extend_schema(request=ArtifactStopInputSerializer, responses={204: None})
    @action(detail=False, methods=['post'], url_path='artifact/stop', pagination_class=None, filter_backends=[])
    def artifact_stop(self, request: Request) -> Response:
        """Stops the agent's turns on what was asked from inside the artifact; what it wrote stays."""
        asked = ArtifactStopInputSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        ArtifactChats().stop(self._artifact(request, asked.validated_data['document']))
        return Response(status=204)

    @staticmethod
    def _artifact(request: Request, pk) -> ProjectDocument:
        """The artifact asked about, on a project the person is on."""
        document = ProjectDocument.objects.filter(pk=pk).first()
        if document is None:
            raise NotFound('No such artifact.')
        ProjectAccess.require_project(request.user, document.project_id)
        return document
