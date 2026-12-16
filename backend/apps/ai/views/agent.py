"""Viewset for the agent registry.

Agents are in-memory config (`apps.ai.agent_registry`), not DB rows, so
this is a plain `ViewSet` keyed on the agent's slug. `list` returns the
team in the order defined by the registry (the canonical team order);
`retrieve` returns one agent or 404; `by_role` looks up the agent
filling a given role (em, tl, pm, …) so consumers can hit the EM
without hard-coding "adaeze".
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
    inline_serializer,
)
from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from apps.ai.agent_registry import agent_registry
from apps.ai.models import ConversationKind, MessageAttachment, MessageCanvas
from apps.ai.serializers import (
    AgentSerializer,
    AttachedCanvasSerializer,
    MessageAttachmentSerializer,
    PaginatedAttachedCanvasSerializer,
)
from apps.ai.views.pagination import SharedItemsPagination
from apps.ai.services.agent_service import AgentService


_PROJECT_ID_PARAM = OpenApiParameter(
    'project_id', str, OpenApiParameter.QUERY,
    description=(
        'Scope per-agent `has_unread` + `latest_message` to this '
        "project's DMs. Omit for workspace-wide previews."
    ),
    required=False,
)


@extend_schema_view(
    list=extend_schema(
        responses={200: AgentSerializer(many=True)},
        parameters=[_PROJECT_ID_PARAM],
    ),
    retrieve=extend_schema(
        responses={200: AgentSerializer},
        parameters=[_PROJECT_ID_PARAM],
    ),
)
class AgentViewSet(ViewSet):
    permission_classes = [IsAuthenticated]
    lookup_field = 'slug'
    lookup_value_regex = r'[a-z_]+'
    agent_service = AgentService()

    def list(self, request: Request) -> Response:
        serializer = AgentSerializer(
            list(agent_registry.teammates.values()),
            many=True,
            context=self._serializer_context(request),
        )
        return Response(serializer.data)

    def retrieve(self, request: Request, slug: str | None = None) -> Response:
        agent_cls = agent_registry.find(slug or '')
        if agent_cls is None:
            raise NotFound(f'No agent registered for slug: {slug!r}')
        serializer = AgentSerializer(
            agent_cls, context=self._serializer_context(request),
        )
        return Response(serializer.data)

    @staticmethod
    def _serializer_context(request: Request) -> dict[str, object]:
        """Forward the optional `?project_id=` query so per-agent
        unread / preview lookups scope to this project's DMs."""
        return {
            'request': request,
            'project_id': request.query_params.get('project_id') or None,
        }

    @extend_schema(
        responses={200: AgentSerializer},
        parameters=[
            _PROJECT_ID_PARAM,
            OpenApiParameter(
                'role',
                str,
                OpenApiParameter.PATH,
                description='Role key (em, tl, pm, staff, senior_be, …).',
            ),
        ],
    )
    @action(
        detail=False,
        methods=['get'],
        url_path=r'by-role/(?P<role>[a-z_]+)',
        url_name='by-role',
    )
    def by_role(self, request: Request, role: str = '') -> Response:
        agent_cls = agent_registry.filling(role)
        if agent_cls is None:
            raise NotFound(f'No agent fills the role: {role!r}')
        return Response(AgentSerializer(agent_cls, context=self._serializer_context(request)).data)

    @extend_schema(
        operation_id='ai_agents_attachments_list',
        responses={
            200: inline_serializer(
                name='PaginatedMessageAttachmentList',
                fields={
                    'count': serializers.IntegerField(),
                    'next': serializers.URLField(allow_null=True),
                    'previous': serializers.URLField(allow_null=True),
                    'results': MessageAttachmentSerializer(many=True),
                },
            ),
        },
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Restrict to attachments shared in the 1:1 '
                'conversation on this project.',
                required=False,
            ),
            OpenApiParameter(
                'limit', int, OpenApiParameter.QUERY,
                description='Cap on the number of attachments returned.',
                required=False,
            ),
            OpenApiParameter(
                'offset', int, OpenApiParameter.QUERY,
                description='Zero-based offset into the result set.',
                required=False,
            ),
        ],
    )
    @action(detail=True, methods=['get'], url_path='attachments')
    def attachments(
        self, request: Request, slug: str | None = None,
    ) -> Response:
        """Latest attachments shared between the caller and this agent.

        Scoped to one-to-one conversations with the given agent (and,
        optionally, a single project). Paginated via DRF's
        `LimitOffsetPagination` — callers pass `?limit=` (and optional
        `?offset=`) and receive `{count, next, previous, results}`.
        Ordered newest first.
        """
        agent_cls = agent_registry.find(slug or '')
        if agent_cls is None:
            raise NotFound(f'No agent registered for slug: {slug!r}')

        qs = (
            MessageAttachment.objects
            .filter(
                message__conversation__kind=ConversationKind.ONE_TO_ONE,
                message__conversation__participants__user=request.user,
                message__sender_user=request.user,
            )
            .filter(
                message__conversation__participants__agent_slug=agent_cls.slug,
            )
            .order_by('-created_at')
            .distinct()
        )

        project_id = request.query_params.get('project_id')
        if project_id:
            qs = qs.filter(message__conversation__project_id=project_id)

        paginator = SharedItemsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = MessageAttachmentSerializer(
            page, many=True, context={'request': request},
        )
        return paginator.get_paginated_response(serializer.data)

    @extend_schema(
        operation_id='ai_agents_canvases_list',
        responses={200: PaginatedAttachedCanvasSerializer},
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Restrict to views drawn in the 1:1 '
                'conversation on this project.',
                required=False,
            ),
            OpenApiParameter(
                'limit', int, OpenApiParameter.QUERY,
                description='Cap on the number of views returned.',
                required=False,
            ),
            OpenApiParameter(
                'offset', int, OpenApiParameter.QUERY,
                description='Zero-based offset into the result set.',
                required=False,
            ),
        ],
    )
    @action(detail=True, methods=['get'], url_path='canvases')
    def canvases(
        self, request: Request, slug: str | None = None,
    ) -> Response:
        """Views this agent drew for the caller, newest first — the
        shared-files listing, for drawings.

        Card fields only. The document is fetched per view when the
        reader opens one, so a long thread of drawings costs one small
        request rather than every document nobody has looked at.
        """
        agent_cls = agent_registry.find(slug or '')
        if agent_cls is None:
            raise NotFound(f'No agent registered for slug: {slug!r}')

        qs = MessageCanvas.objects.drawn_for(
            request.user,
            agent_slug=agent_cls.slug,
            project_id=request.query_params.get('project_id') or None,
        )
        paginator = SharedItemsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_response(
            AttachedCanvasSerializer(page, many=True).data,
        )
