"""The threads the caller was last talking in: `GET /ai/conversations/recent/?project_id=`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.ai.serializers import ConversationSerializer, RecentConversationsQuerySerializer
from apps.ai.services.recent_conversations import RecentConversations


class ConversationRecentMixin:
    """For `ConversationViewSet`: the caller's direct messages and
    channels on a project that have had something said in them, most
    recently active first, a page at a time."""

    @extend_schema(
        responses={200: ConversationSerializer(many=True)},
        parameters=[RecentConversationsQuerySerializer],
    )
    @action(detail=False, methods=['get'], url_path='recent', filter_backends=[])
    def recent(self, request: Request) -> Response:
        params = RecentConversationsQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        project = ProjectAccess.require_project(request.user, params.validated_data['project_id'])
        page = self.paginate_queryset(RecentConversations().of(self.get_queryset(), project.pk))
        return self.get_paginated_response(self.get_serializer(page, many=True).data)
