"""The admin's first read of one project.

Who is on it, is the work moving, is the sprint going to land.
Three aggregates in one response, so the surface that asks makes one
request rather than fetching the roster, the board and the feed and
counting them in a browser.

Same gate as the project detail it sits beside: whoever can manage
the project can read it.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
)
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.models import Project
from apps.projects.permissions import CanManageProjectPermission

from apps.organizations.serializers import ProjectOverviewSerializer
from apps.organizations.services import ProjectOverviewService, ProjectTeamService

DEFAULT_DAYS = 7
MAX_DAYS = 90

DAYS_PARAM = OpenApiParameter(
    'days',
    int,
    OpenApiParameter.QUERY,
    description=(
        'The window the movement figures cover — updates '
        f'and completed tasks. Defaults to 7, capped at {MAX_DAYS}. '
        'The status breakdowns ignore it: a board is a board.'
    ),
    required=False,
)


class ProjectOverviewView(APIView):
    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    organization_url_kwarg = 'org_id'
    serializer_class = ProjectOverviewSerializer
    team_service_class = ProjectTeamService

    @extend_schema(
        operation_id='organizations_project_overview',
        summary='Summarise one project',
        parameters=[DAYS_PARAM],
        responses={
            200: ProjectOverviewSerializer,
            403: OpenApiResponse(description='Caller cannot manage it.'),
            404: OpenApiResponse(description='No such project in this org.'),
        },
    )
    def get(self, request, org_id, project_id):
        # Scoped to the organisation in the URL, so a project id from
        # another org reads as absent rather than as a refusal.
        project = get_object_or_404(
            Project, id=project_id, organization_id=org_id,
        )
        overview = ProjectOverviewService(self.team_service_class()).overview_for(
            project_id=project.id, days=_days(request),
        )
        return Response(self.serializer_class(overview).data)


def _days(request) -> int:
    """A window a caller cannot make unbounded."""
    raw = request.query_params.get('days')
    try:
        days = int(raw) if raw is not None else DEFAULT_DAYS
    except (TypeError, ValueError):
        return DEFAULT_DAYS
    return max(1, min(days, MAX_DAYS))
