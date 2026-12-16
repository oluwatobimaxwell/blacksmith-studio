"""`ProjectDailySummaryListView` — the admin's daily activity feed for
one workspace project.

Reads the org→project relationship directly (`organization.projects`).
The project is scoped to the URL's org so a
manager can only read feeds for projects that live in a workspace they
manage.

Read-only by design: summaries are written overnight by the EM's
generation pipeline, never by an admin HTTP action.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from apps.projects.permissions import CanViewProjectPermission

from apps.standups.filters import DeveloperDailySummaryFilter
from apps.standups.models import DeveloperDailySummary
from apps.standups.serializers import DeveloperDailySummarySerializer


@extend_schema_view(
    get=extend_schema(
        summary="List a project's daily activity summaries",
        description=(
            'Paginated, newest-first feed of the EM-authored daily '
            'developer summaries for one workspace project, read straight '
            'off `organization.projects`. Filterable by developer, level, '
            'summary date, and free text. Gated by the project-scoped '
            '`can_view_project` capability — project owner OR org '
            'owner / admin / instructor.'
        ),
        responses={
            200: DeveloperDailySummarySerializer,
            403: OpenApiResponse(
                description='Caller cannot view this project.',
            ),
        },
    ),
)
class ProjectDailySummaryListView(ListAPIView):
    # Pagination (StandardPageNumberPagination) and the DjangoFilterBackend
    # both come from the project-wide DRF defaults — the view only names
    # its filterset.
    permission_classes = [IsAuthenticated, CanViewProjectPermission]
    serializer_class = DeveloperDailySummarySerializer
    filterset_class = DeveloperDailySummaryFilter

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return DeveloperDailySummary.objects.none()
        return (
            DeveloperDailySummary.objects
            .select_related('user', 'project')
            .filter(
                organization_id=self.kwargs['org_id'],
                project_id=self.kwargs['project_id'],
            )
            .order_by('-summary_date', '-created_at')
        )


