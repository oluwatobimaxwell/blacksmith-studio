"""Filing agent-authored views against sprints and tasks.

List, attach, detach — no update, because an attachment has nothing to
change: it is the statement "this view belongs to this work", and
revising it means detaching and filing it somewhere else.

Scoped by project membership rather than by conversation. That is the
point of the feature: a view attached to a sprint is part of that
sprint's record, readable by anyone who can read the sprint, including
teammates who were never in the thread that produced it.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.status import HTTP_201_CREATED

from apps.projects.access import ProjectAccess

from apps.ai.filters import CanvasAttachmentFilter
from apps.ai.models import CanvasAttachment
from apps.ai.serializers import (
    CanvasAttachmentCreateSerializer,
    CanvasAttachmentSerializer,
)


@extend_schema_view(
    list=extend_schema(
        summary='List the views filed against a sprint or task',
        description=(
            'Card fields only — the document body is fetched per view '
            'from the canvas retrieve endpoint when the reader opens '
            'one.'
        ),
    ),
    create=extend_schema(
        summary='File a view against a sprint or task',
        request=CanvasAttachmentCreateSerializer,
        responses={201: CanvasAttachmentSerializer},
    ),
    destroy=extend_schema(
        summary='Unfile a view',
        description=(
            'Removes the link only. The view itself is untouched and '
            'stays in the conversation that produced it.'
        ),
    ),
)
class CanvasAttachmentViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsAuthenticated]
    filterset_class = CanvasAttachmentFilter

    def get_serializer_class(self):
        if self.action == 'create':
            return CanvasAttachmentCreateSerializer
        return CanvasAttachmentSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CanvasAttachment.objects.none()
        user = self.request.user
        return (
            CanvasAttachment.objects
            .filter(
                ProjectAccess.member_q(user, 'sprint__project')
                | ProjectAccess.member_q(user, 'task__sprint__project'),
            )
            .select_related('canvas', 'attached_by_user')
            .distinct()
        )

    def create(self, request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        attachment = serializer.save()
        # Answer in the read shape: the client puts the new card
        # straight into the list it is already showing.
        return Response(
            CanvasAttachmentSerializer(attachment).data,
            status=HTTP_201_CREATED,
        )
