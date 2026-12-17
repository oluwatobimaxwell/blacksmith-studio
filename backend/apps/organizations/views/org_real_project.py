"""Admin-scoped read of the real `Project` rows homed in this org.

These are the workspace projects (`Project.organization == org`) whose member
rosters admins manage via the project-member endpoints.

  - GET /api/organizations/<uuid:org_id>/projects/               (list)
  - GET /api/organizations/<uuid:org_id>/projects/<project_id>/  (detail)

The list is paginated via the project-wide `StandardPageNumberPagination`,
so the dashboard can ask for `?page_size=5` and read the true `count` off
the envelope instead of slicing client-side.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status as http_status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import (
    ListAPIView,
    RetrieveDestroyAPIView,
    get_object_or_404,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.models import Project, ProjectStatus
from apps.projects.services import ProjectDeletionService
from apps.projects.services.project_deletion_service import ProjectDeleteBlocked

from apps.projects.permissions import CanManageProjectPermission

from apps.organizations.permissions import CanManageTeamProjectsPermission
from apps.organizations.serializers import (
    OrgWorkspaceProjectSerializer,
    WorkspaceProjectSummarySerializer,
)
from apps.organizations.services import WorkspaceProjectSummaryService, org_projects

DEFAULT_DAYS = 7
MAX_DAYS = 90

DAYS_PARAM = OpenApiParameter(
    'days',
    int,
    OpenApiParameter.QUERY,
    description=(
        'How far back a project counts as having moved. Defaults to 7, '
        f'capped at {MAX_DAYS}.'
    ),
    required=False,
)


def _org_projects(org_id):
    return org_projects(org_id)


@extend_schema_view(
    get=extend_schema(
        operation_id='organizations_workspace_projects_list',
        summary="List an org's workspace projects",
        description=(
            'Paginated, most-recently-active-first list of the real '
            '`Project` rows homed in this organization '
            '(`organization.projects`), each annotated with its active '
            '`developer_count`. Powers the admin team-projects list and '
            'dashboard. Manager-only (`can_manage_team_projects`).'
        ),
        responses={
            200: OrgWorkspaceProjectSerializer,
            403: OpenApiResponse(description='Caller cannot manage this org.'),
        },
    ),
)
class OrgRealProjectListView(ListAPIView):
    permission_classes = [IsAuthenticated, CanManageTeamProjectsPermission]
    organization_url_kwarg = 'org_id'
    serializer_class = OrgWorkspaceProjectSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        return _org_projects(self.kwargs['org_id']).order_by('-updated_at')


class WorkspaceProjectStatusView(APIView):
    """Base for the two lifecycle moves — one field, two directions,
    and the same lookup and gate behind both."""

    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    organization_url_kwarg = 'org_id'

    def _move(self, org_id, project_id, status: str) -> Response:
        project = get_object_or_404(_org_projects(org_id), id=project_id)
        if project.status != status:
            project.status = status
            project.save(update_fields=['status', 'updated_at'])
        return Response(
            OrgWorkspaceProjectSerializer(
                get_object_or_404(_org_projects(org_id), id=project_id),
            ).data,
        )


@extend_schema(
    operation_id='organizations_workspace_project_archive',
    summary='Archive a workspace project',
    request=None,
    responses={
        200: OrgWorkspaceProjectSerializer,
        403: OpenApiResponse(description='Caller cannot manage it.'),
    },
)
class OrgWorkspaceProjectArchiveView(WorkspaceProjectStatusView):
    """Put the project down. Everything it holds stays; it stops
    appearing as work in progress."""

    def post(self, request, org_id, project_id):
        return self._move(org_id, project_id, ProjectStatus.ARCHIVED)


@extend_schema(
    operation_id='organizations_workspace_project_restore',
    summary='Restore an archived workspace project',
    request=None,
    responses={
        200: OrgWorkspaceProjectSerializer,
        403: OpenApiResponse(description='Caller cannot manage it.'),
    },
)
class OrgWorkspaceProjectRestoreView(WorkspaceProjectStatusView):
    """Take the project back out of the archive."""

    def post(self, request, org_id, project_id):
        return self._move(org_id, project_id, ProjectStatus.ACTIVE)


@extend_schema_view(
    get=extend_schema(
        operation_id='organizations_workspace_projects_retrieve',
        summary="Retrieve one of an org's workspace projects",
        description=(
            'One real `Project` homed in this organization, annotated with '
            'its active `developer_count`. Backs the admin team-project '
            'detail view. Manager-only (`can_manage_team_projects`).'
        ),
        responses={
            200: OrgWorkspaceProjectSerializer,
            403: OpenApiResponse(description='Caller cannot manage this org.'),
            404: OpenApiResponse(description='No such project in this org.'),
        },
    ),
)
class OrgRealProjectDetailView(RetrieveDestroyAPIView):
    # Widened from `can_manage_team_projects` (org-scoped) to
    # `can_manage_project` — a plain project owner (who isn't
    # necessarily an org manager) should be able to read their own
    # project's detail. The list view above stays org-scoped because
    # it enumerates every project in the org.
    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    serializer_class = OrgWorkspaceProjectSerializer
    lookup_url_kwarg = 'project_id'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        return _org_projects(self.kwargs['org_id'])

    def destroy(self, request, *args, **kwargs):
        """Delete the project outright. Refuses with 400 when
        something is holding it, naming what."""
        project = self.get_object()
        try:
            ProjectDeletionService().delete(project)
        except ProjectDeleteBlocked as exc:
            raise ValidationError({'detail': exc.detail}) from exc
        return Response(status=http_status.HTTP_204_NO_CONTENT)


class OrgWorkspaceProjectSummaryView(APIView):
    """The org's projects in numbers: how many there are, how many
    need staffing, and how many have moved inside the window.

    The dashboard used to read a hundred rows and count two of these
    itself, which is a number that stops being true at the hundred
    and first project."""

    permission_classes = [IsAuthenticated, CanManageTeamProjectsPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        operation_id='organizations_workspace_projects_summary',
        summary="Count an org's workspace projects",
        parameters=[DAYS_PARAM],
        responses={
            200: WorkspaceProjectSummarySerializer,
            403: OpenApiResponse(description='Caller cannot manage this org.'),
        },
    )
    def get(self, request, org_id):
        summary = WorkspaceProjectSummaryService().summarize(
            org_id=org_id, days=_days(request),
        )
        return Response(WorkspaceProjectSummarySerializer(summary).data)


def _days(request) -> int:
    raw = request.query_params.get('days')
    try:
        days = int(raw) if raw is not None else DEFAULT_DAYS
    except (TypeError, ValueError):
        return DEFAULT_DAYS
    return max(1, min(days, MAX_DAYS))
