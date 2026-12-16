"""The org dashboard's member reads: a page of the roster, and the
roster in numbers.

Two endpoints because they answer two questions and cost two
different things. The list pages — five rows for a panel, twenty for
a table, `count` for the total — so a cohort of four thousand is the
same request as a cohort of four. The summary is aggregates only: the
figures the overview prints, without the rows behind them.

Neither hands back a whole collection for somebody to count in a
browser, which is the shape that works until an organisation grows.

Members, not managers: the Managers page lists those, and pooling the
two answers "how many are working" against a count that includes
people who were never here to work.

Both are gated on `can_manage_members`, the same capability the
Members page requires.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.serializers import MemberActivitySerializer, MemberSummarySerializer
from apps.organizations.services import (
    MemberActivityService,
    MemberProjectsService,
    MemberSummaryService,
)

DEFAULT_DAYS = 7
MAX_DAYS = 90

DAYS_PARAM = OpenApiParameter(
    'days',
    int,
    OpenApiParameter.QUERY,
    description=(
        'How far back the call and credit counts reach. Defaults to 7, '
        f'capped at {MAX_DAYS}. `last_active_at` ignores it — a member '
        'quiet for longer than the window still has a last seen.'
    ),
    required=False,
)

STATE_PARAM = OpenApiParameter(
    'state',
    str,
    OpenApiParameter.QUERY,
    description=(
        'Which slice: `attention` (invited, never started, or gone '
        'quiet), `working`, or `all`. Defaults to `all`. The count on '
        'the response is the count for that slice.'
    ),
    required=False,
    enum=['all', 'attention', 'working'],
)


class MemberActivityView(ListAPIView):
    """A page of the roster, worst first."""

    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    serializer_class = MemberActivitySerializer
    organization_url_kwarg = 'org_id'

    @extend_schema(parameters=[DAYS_PARAM, STATE_PARAM])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        return MemberActivityService().roster(
            org_id=self.kwargs['org_id'],
            days=days_from(self.request),
            state=self.request.query_params.get('state', 'all'),
        )

    def paginate_queryset(self, queryset):
        """Projects are joined onto the page rather than the roster —
        one query for the rows about to be serialized."""
        page = super().paginate_queryset(queryset)
        if page is not None:
            MemberProjectsService().attach(
                org_id=self.kwargs['org_id'], rows=page,
            )
        return page


class MemberSummaryView(APIView):
    """The roster in numbers: how many there are, how many worked,
    how many want somebody, and what they asked of an agent."""

    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        parameters=[DAYS_PARAM],
        responses={200: MemberSummarySerializer},
    )
    def get(self, request, org_id):
        summary = MemberSummaryService().summarize(
            org_id=org_id, days=days_from(request),
        )
        return Response(MemberSummarySerializer(summary).data)


def days_from(request) -> int:
    """A window a caller cannot make unbounded — the aggregate walks
    every call in it."""
    raw = request.query_params.get('days')
    try:
        days = int(raw) if raw is not None else DEFAULT_DAYS
    except (TypeError, ValueError):
        return DEFAULT_DAYS
    return max(1, min(days, MAX_DAYS))
