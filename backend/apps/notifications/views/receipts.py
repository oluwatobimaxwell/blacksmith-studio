"""`NotificationReceiptViewSet` — paginated in-app inbox feed plus
mark-read endpoints. Receipt rows are written by the dispatcher and
read here; clients never POST receipts directly."""

from __future__ import annotations

from uuid import UUID

from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.mixins import ListModelMixin
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from apps.notifications.enums import ATTENTION_EVENT_KINDS
from apps.notifications.models import NotificationReceipt
from apps.notifications.serializers import NotificationReceiptSerializer
from apps.notifications.services.receipts import NotificationReceipts


class _InboxPagination(LimitOffsetPagination):
    """Bounded inbox feed — sidebar bell dropdown only renders the
    most recent slice; the full inbox surface paginates via offset."""
    default_limit = 20
    max_limit = 100


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description=(
                    'Scope the inbox to one project. Matches '
                    "`context.project_id` on the receipt. Bad UUIDs are "
                    'ignored (no filter applied) so the FE never has to '
                    'guard against the param.'
                ),
                required=False,
            ),
        ],
    ),
)
class NotificationReceiptViewSet(ListModelMixin, GenericViewSet):
    """`GET /api/notifications/receipts/` — paginated inbox feed.
    `GET /receipts/unread-count/` — workspace-wide unread total.
    `POST /receipts/<id>/mark-read/` — single mark-read.
    `POST /receipts/<id>/mark-unread/` — single mark-unread.
    `POST /receipts/mark-all-read/` — bulk mark-read."""

    serializer_class = NotificationReceiptSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = _InboxPagination

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return NotificationReceipt.objects.none()
        qs = (
            NotificationReceipt.objects
            .filter(user=self.request.user)
            .order_by('-created_at')
        )
        project_id = _coerce_uuid(
            self.request.query_params.get('project_id'),
        )
        if project_id:
            # Project lives in the dispatcher-captured context payload,
            # not as a column — `context.project_id` is set by every
            # project-scoped handler. JSONField lookup is fine here:
            # the inbox is paginated (≤100 rows) and inboxes are
            # per-user, so the outer `user=…` filter already shrinks
            # the candidate set hard.
            qs = qs.filter(context__project_id=project_id)
        return qs

    @extend_schema(responses={204: None, 404: None})
    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request: Request, pk: str | None = None) -> Response:
        """Stamp `read_at = now()` for one receipt. Idempotent —
        already-read or already-clear receipts return 204 the same
        way, so the FE doesn't have to handle a "did nothing" code."""
        if not NotificationReceipts(request.user).mark_read(pk):
            raise NotFound('Notification not found.')
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(responses={204: None, 404: None})
    @action(detail=True, methods=['post'], url_path='mark-unread')
    def mark_unread(self, request: Request, pk: str | None = None) -> Response:
        """Clear `read_at` for one receipt, so it counts again: somebody
        opened it and wants to come back to it. Idempotent like
        `mark_read`."""
        if not NotificationReceipts(request.user).mark_unread(pk):
            raise NotFound('Notification not found.')
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        responses={200: None},
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description=(
                    'Only this project\'s receipts. Same matching rules '
                    'as the list endpoint.'
                ),
                required=False,
            ),
        ],
    )
    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request: Request) -> Response:
        """Stamp `read_at = now()` for every unread receipt, or every one
        of a project's when `project_id` is set, so "Mark all read" in a
        project's panel leaves the other projects' alone. Returns the
        number cleared."""
        project_id = _coerce_uuid(request.query_params.get('project_id'))
        return Response({'marked_read': NotificationReceipts(request.user).mark_all_read(project_id)})

    @extend_schema(
        responses={200: None},
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description=(
                    'Scope the count to one project. Same matching rules '
                    'as the list endpoint.'
                ),
                required=False,
            ),
        ],
    )
    @action(detail=False, methods=['get'], url_path='unread-count')
    def unread_count(self, request: Request) -> Response:
        """Count of unread receipts driving the bell badge: only the
        kinds that need attention (`ATTENTION_EVENT_KINDS`). Scoped to
        a project when `project_id` is set so the badge tracks the
        same slice the inbox surface is showing."""
        qs = NotificationReceipt.objects.filter(
            user=request.user,
            read_at__isnull=True,
            event_kind__in=ATTENTION_EVENT_KINDS,
        )
        project_id = _coerce_uuid(request.query_params.get('project_id'))
        if project_id:
            qs = qs.filter(context__project_id=project_id)
        return Response({'count': qs.count()})


def _coerce_uuid(value: str | None) -> str | None:
    """Best-effort UUID parse — returns the canonical str form or
    `None` for empty / malformed input. Lets the view ignore garbage
    query-string values silently instead of 500-ing."""
    if not value:
        return None
    try:
        return str(UUID(value))
    except (TypeError, ValueError):
        return None
