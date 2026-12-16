"""Comment threads on one artifact, at `documents/<document_id>/threads/`: listed, opened, replied to, resolved, and
their suggestions accepted or rejected. Anyone on the artifact's project may."""

from __future__ import annotations

from functools import cached_property

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from apps.comments.serializers import CommentSerializer
from apps.projects.access import ProjectAccess
from apps.projects.artifacts import ArtifactRefused
from apps.projects.artifacts.comments import ArtifactSuggestions, ArtifactThreads
from apps.projects.models import ArtifactThreadStatus, ProjectDocument
from apps.projects.serializers.artifact_threads import (
    ArtifactThreadSerializer,
    OpenThreadInputSerializer,
    SuggestionDecisionInputSerializer,
    ThreadReplyInputSerializer,
    ThreadStatusInputSerializer,
)

__all__ = ['ArtifactThreadViewSet']


class ArtifactThreadViewSet(GenericViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = ArtifactThreadSerializer
    pagination_class = None

    @extend_schema(responses={200: ArtifactThreadSerializer(many=True)})
    def list(self, request, document_id=None):
        return Response(ArtifactThreadSerializer(self._threads.listed(), many=True).data)

    @extend_schema(request=OpenThreadInputSerializer, responses={201: ArtifactThreadSerializer})
    def create(self, request, document_id=None):
        given = self._valid(OpenThreadInputSerializer)
        thread = self._refusing(lambda: self._threads.open(user=request.user, **given))
        return Response(self._shown(thread.pk), status=status.HTTP_201_CREATED)

    @extend_schema(request=ThreadStatusInputSerializer, responses={200: ArtifactThreadSerializer})
    def partial_update(self, request, document_id=None, pk=None):
        resolved = self._valid(ThreadStatusInputSerializer)['status'] == ArtifactThreadStatus.RESOLVED
        self._threads.resolve(self._refusing(lambda: self._threads.find(pk)), resolved=resolved)
        return Response(self._shown(pk))

    @extend_schema(request=ThreadReplyInputSerializer, responses={201: CommentSerializer})
    @action(detail=True, methods=['post'])
    def replies(self, request, document_id=None, pk=None):
        body = self._valid(ThreadReplyInputSerializer)['body']
        comment = self._refusing(lambda: self._threads.reply(self._threads.find(pk), body, user=request.user))
        return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=SuggestionDecisionInputSerializer, responses={200: ArtifactThreadSerializer})
    @action(detail=True, methods=['patch'], url_path=r'suggestions/(?P<suggestion_id>[0-9a-f-]+)')
    def decide(self, request, document_id=None, pk=None, suggestion_id=None):
        accepted = self._valid(SuggestionDecisionInputSerializer)['accepted']
        thread = self._refusing(lambda: self._threads.find(pk))
        suggestion = thread.suggestions.filter(pk=suggestion_id).first()
        if suggestion is None:
            raise NotFound('That suggestion is not in this comment.')
        self._refusing(lambda: ArtifactSuggestions().decide(suggestion, accepted=accepted))
        return Response(self._shown(pk))

    @cached_property
    def _threads(self) -> ArtifactThreads:
        document = ProjectDocument.objects.filter(
            ProjectAccess.member_q(self.request.user), pk=self.kwargs['document_id']
        ).first()
        if document is None:
            raise NotFound('Artifact not found.')
        return ArtifactThreads(document)

    def _shown(self, thread_id) -> dict:
        return ArtifactThreadSerializer(self._threads.listed().get(pk=thread_id)).data

    def _valid(self, serializer_class) -> dict:
        given = serializer_class(data=self.request.data)
        given.is_valid(raise_exception=True)
        return given.validated_data

    @staticmethod
    def _refusing(call):
        try:
            return call()
        except ArtifactRefused as exc:
            raise ValidationError({'detail': [str(exc)]}) from exc
