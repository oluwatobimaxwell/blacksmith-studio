"""Viewset for the `Conversation` resource.

Standard list / retrieve / create handled by `ModelViewSet`. We override
`create` because starting a conversation isn't a vanilla `serializer.save()` —
it builds participants + per-agent `AgentRun`s atomically through the service.

`get_queryset` enforces the only auth rule: you see (and can fetch) a
conversation iff you're one of its participants. PATCH/DELETE are
deliberately left off the allowed methods list until we know what
"archive" / "leave" should mean.
"""

from __future__ import annotations

from django.db.models import (
    BooleanField,
    Case,
    F,
    IntegerField,
    OuterRef,
    Subquery,
    Value,
    When,
)
from django.db.models.functions import Coalesce
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import (
    NotFound,
    PermissionDenied,
    ValidationError,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.ai.agent_registry import UnknownAgentError
from apps.ai.filters import ConversationFilter
from apps.ai.models import (
    Conversation,
    ConversationKind,
    ConversationParticipant,
    ConversationStatus,
    MessageCanvas,
)
from apps.ai.serializers import (
    AttachedCanvasSerializer,
    ChannelCountsSerializer,
    ChannelMemberInputSerializer,
    ConversationSerializer,
    PaginatedAttachedCanvasSerializer,
    StartConversationInputSerializer,
)
from apps.ai.views.conversation_recent import ConversationRecentMixin
from apps.ai.views.pagination import SharedItemsPagination
from apps.ai.services.agent_service import AgentService
from apps.ai.services.conversation_lookup_service import ConversationLookupService
from apps.ai.services.exceptions import (
    CannotRemoveLastMember,
    ChannelClosed,
    ChannelOnlyOperation,
    ChannelTopicRequired,
    ConversationAccessDenied,
    ConversationArchiveForbidden,
    DirectMessageNotAllowed,
    MemberSetupIncomplete,
)


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'page', int, OpenApiParameter.QUERY,
                description='Page number (1-based).',
                required=False,
            ),
        ],
    ),
    create=extend_schema(
        request=StartConversationInputSerializer,
        responses={201: ConversationSerializer},
    ),
)
class ConversationViewSet(ConversationRecentMixin, ModelViewSet):
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'delete', 'head', 'options']
    service = AgentService()
    lookup_service = ConversationLookupService()
    filterset_class = ConversationFilter

    def get_queryset(self):
        # Anonymous schema generation (drf-spectacular) hits this without
        # a user — return an empty queryset so it can inspect the model.
        if getattr(self, 'swagger_fake_view', False):
            return Conversation.objects.none()
        # Order by latest activity — when a channel has no messages
        # yet, fall back to its creation time so freshly created rows
        # don't bubble to the top in DBs that put NULLs first on a
        # DESC sort (Postgres). One unified "most-recently-active
        # first" order across all rows.
        # Pinned channels (seeded defaults) sort to the top of the
        # rail so day-to-day rooms are always within reach. The
        # default `#general` is anchored to the absolute top of that
        # bucket — it's the team room and shouldn't drift below
        # other pinned rooms based on activity.
        # Per-row `has_unread` driven by the caller's own
        # `ConversationParticipant.last_read_at` vs the conversation's
        # `last_message_at`. Subquery scoped to the caller so a single
        # list query covers every channel and DM the sidebar renders.
        my_last_read = ConversationParticipant.objects.filter(
            conversation=OuterRef('pk'), user=self.request.user,
        ).values('last_read_at')[:1]
        return (
            Conversation.objects
            .filter(participants__user=self.request.user)
            .select_related('project')
            .prefetch_related('participants')
            .annotate(
                activity_at=Coalesce('last_message_at', 'created_at'),
                is_root_channel=Case(
                    When(title='general', is_default=True, then=Value(0)),
                    default=Value(1),
                    output_field=IntegerField(),
                ),
                _my_last_read_at=Subquery(my_last_read),
                has_unread=Case(
                    When(last_message_at__isnull=True, then=Value(False)),
                    When(
                        _my_last_read_at__isnull=True,
                        then=Value(True),
                    ),
                    When(
                        last_message_at__gt=F('_my_last_read_at'),
                        then=Value(True),
                    ),
                    default=Value(False),
                    output_field=BooleanField(),
                ),
            )
            .order_by('-is_pinned', 'is_root_channel', '-activity_at')
            .distinct()
        )

    def destroy(self, request: Request, *args, **kwargs) -> Response:
        """Default (system-seeded) channels can't be removed — they're
        part of the project's permanent shape. Returns 403 so the FE
        can render a useful "this is a default room" message instead
        of just hiding the button.
        """
        instance = self.get_object()
        if instance.is_default:
            raise PermissionDenied(
                "This is a default channel and can't be removed.",
            )
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        responses={200: ChannelCountsSerializer},
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Scope counts to a single project.',
                required=False,
            ),
        ],
    )
    @action(detail=False, methods=['get'], url_path='channel-counts')
    def channel_counts(self, request: Request) -> Response:
        """Open/closed channel tallies for the current user, used to
        size the conversations menu badge without round-tripping the
        full archived list."""
        qs = (
            Conversation.objects
            .filter(
                participants__user=request.user,
                kind=ConversationKind.CHANNEL,
            )
            .distinct()
        )
        project_id = request.query_params.get('project_id')
        if project_id:
            qs = qs.filter(project_id=project_id)
        return Response({
            'open': qs.filter(status=ConversationStatus.OPEN).count(),
            'closed': qs.filter(status=ConversationStatus.CLOSED).count(),
        })

    def create(self, request: Request, *args, **kwargs) -> Response:
        input_ser = StartConversationInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        data = input_ser.validated_data
        try:
            convo = self.service.start_conversation(
                user=request.user,
                kind=data['kind'],
                agent_slugs=data['agent_slugs'],
                project_id=data.get('project_id') or None,
                title=data.get('title', ''),
                topic=data.get('topic', ''),
                extra_user_ids=data.get('extra_user_ids') or None,
                conversation_id=data.get('id'),
            )
        except UnknownAgentError as exc:
            return Response({'detail': exc.said}, status=status.HTTP_400_BAD_REQUEST)
        except ChannelTopicRequired as exc:
            raise ValidationError({'topic': exc.said})
        except MemberSetupIncomplete as exc:
            raise ValidationError({'detail': exc.said})
        except DirectMessageNotAllowed as exc:
            raise ValidationError(exc.said)
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        return Response(
            ConversationSerializer(convo, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        request=StartConversationInputSerializer,
        responses={200: ConversationSerializer, 201: ConversationSerializer},
    )
    @action(detail=False, methods=['post'], url_path='get-or-create')
    def get_or_create(self, request: Request) -> Response:
        """Resolve the conversation for a given identity — return the
        existing row when one already matches (200), otherwise start a
        fresh one via the same path `create` uses (201). The identity
        that counts is the natural fingerprint for the kind (channel
        topic, DM pair, growth-review-per-project, etc.)."""
        input_ser = StartConversationInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        data = input_ser.validated_data
        try:
            convo, created = self.lookup_service.get_or_create(
                user=request.user,
                kind=data['kind'],
                agent_slugs=data['agent_slugs'],
                project_id=data.get('project_id') or None,
                title=data.get('title', ''),
                topic=data.get('topic', ''),
                extra_user_ids=data.get('extra_user_ids') or None,
                sprint_id=data.get('sprint_id') or None,
                task_id=data.get('task_id') or None,
                organization_id=data.get('organization_id') or None,
                job_id=data.get('job_id') or None,
            )
        except UnknownAgentError as exc:
            return Response({'detail': exc.said}, status=status.HTTP_400_BAD_REQUEST)
        except ChannelTopicRequired as exc:
            raise ValidationError({'topic': exc.said})
        except MemberSetupIncomplete as exc:
            raise ValidationError({'detail': exc.said})
        except DirectMessageNotAllowed as exc:
            raise ValidationError(exc.said)
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        return Response(
            ConversationSerializer(convo, context={'request': request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @extend_schema(responses={200: ConversationSerializer})
    @action(detail=True, methods=['post'], url_path='close')
    def close(self, request: Request, pk: str | None = None) -> Response:
        try:
            convo = self.service.close_channel(
                user=request.user, conversation_id=pk,
            )
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        except ConversationArchiveForbidden as exc:
            raise PermissionDenied(exc.said)
        except ChannelOnlyOperation as exc:
            raise ValidationError({'detail': exc.said})
        return Response(ConversationSerializer(convo, context={'request': request}).data)

    @extend_schema(
        operation_id='ai_conversations_canvases_list',
        responses={200: PaginatedAttachedCanvasSerializer},
        parameters=[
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
    def canvases(self, request: Request, pk: str | None = None) -> Response:
        """Every view drawn in this thread, newest first. Card fields
        only; the document is fetched per view when the reader opens
        one. A thread the caller is not in is a 404, as the thread
        itself is."""
        conversation = self.get_object()
        qs = MessageCanvas.objects.in_conversation(conversation)
        paginator = SharedItemsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_response(
            AttachedCanvasSerializer(page, many=True).data,
        )

    @extend_schema(responses={204: None, 404: None})
    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request: Request, pk: str | None = None) -> Response:
        """Stamp the caller's last_read_at on this conversation so the
        unread badge clears. Idempotent. Returns 204 — the FE drives
        every follow-up off cache invalidation (agents list,
        conversations list, notifications counts), so there's nothing
        to read out of the response body."""
        try:
            self.service.mark_conversation_read(
                user=request.user, conversation_id=pk,
            )
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        request=ChannelMemberInputSerializer,
        responses={201: ConversationSerializer},
    )
    @action(detail=True, methods=['post'], url_path='members')
    def add_member(self, request: Request, pk: str | None = None) -> Response:
        input_ser = ChannelMemberInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        slug = input_ser.validated_data['agent_slug'].strip()
        if not slug:
            raise ValidationError({'agent_slug': 'Required.'})
        try:
            convo = self.service.add_channel_member(
                user=request.user,
                conversation_id=pk,
                agent_slug=slug,
            )
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        except UnknownAgentError as exc:
            raise ValidationError({'agent_slug': exc.said})
        except ChannelOnlyOperation as exc:
            raise ValidationError({'detail': exc.said})
        except ChannelClosed as exc:
            raise ValidationError({'detail': exc.said})
        return Response(
            ConversationSerializer(convo, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'agent_slug', str, OpenApiParameter.PATH,
                description='Slug of the agent to remove from the channel.',
                required=True,
            ),
        ],
        responses={200: ConversationSerializer},
    )
    @action(
        detail=True,
        methods=['delete'],
        url_path=r'members/(?P<agent_slug>[^/.]+)',
    )
    def remove_member(
        self,
        request: Request,
        pk: str | None = None,
        agent_slug: str | None = None,
    ) -> Response:
        try:
            convo = self.service.remove_channel_member(
                user=request.user,
                conversation_id=pk,
                agent_slug=agent_slug or '',
            )
        except ConversationAccessDenied as exc:
            raise NotFound(exc.said)
        except ChannelOnlyOperation as exc:
            raise ValidationError({'detail': exc.said})
        except CannotRemoveLastMember as exc:
            raise ValidationError({'detail': exc.said})
        return Response(ConversationSerializer(convo, context={'request': request}).data)
