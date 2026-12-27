"""A screenshot an agent took in the chat: `GET /project-sessions/<id>/preview-shots/<shot_id>/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.preview_shot import PreviewShotSerializer
from apps.sprints.services.checks.preview_shots import PreviewShots


class SessionPreviewShotMixin:
    """For `ProjectSessionViewSet`. Gone once it was swept, when no test case took it as evidence."""

    @extend_schema(responses={200: PreviewShotSerializer})
    @action(
        detail=True, methods=['get'], url_path=r'preview-shots/(?P<shot_id>[^/.]+)',
        pagination_class=None, filter_backends=[],
    )
    def preview_shot(self, request: Request, pk: str | None = None, shot_id: str = '') -> Response:
        shot = PreviewShots.of(self.get_object(), shot_id)
        if shot is None:
            raise NotFound('This screenshot is no longer kept.')
        return Response(PreviewShotSerializer(shot, context={'request': request}).data)
