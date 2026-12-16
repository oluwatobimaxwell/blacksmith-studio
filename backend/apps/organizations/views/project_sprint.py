"""The admin's reads of a project's sprints, and the three things
they can do to one.

Archiving, reopening and deleting live here rather than on the
apprentice-facing sprint routes, which scope every queryset to the
caller's own project memberships: an org owner reading somebody
else's project is not a member of it, so those routes answer 404
before any permission runs.

Every sprint the project has run, newest first, each with its board
counted beside it. Paginated by the project-wide default, so a
project with eighty sprints costs a page like a project with three.

Opening one adds the brief — the sprint written out in full, which a
page of rows has no use for.

Same gate as the project overview they sit beside: whoever can manage
the project can read them, and the same people can retire one.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status as http_status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveDestroyAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.sprints.services.actor import ActorContext
from apps.projects.permissions import CanManageProjectPermission
from apps.sprints.models import Sprint
from apps.sprints.services import SprintService
from apps.sprints.services.exceptions import (
    SprintTransitionError,
)

from apps.organizations.serializers import (
    OrgProjectSprintDetailSerializer,
    OrgProjectSprintSerializer,
)
from apps.organizations.services import ProjectSprintService


@extend_schema(
    operation_id='organizations_project_sprints_list',
    summary="List a project's sprints",
    responses={
        200: OrgProjectSprintSerializer,
        403: OpenApiResponse(description='Caller cannot manage it.'),
    },
)
class ProjectSprintListView(ListAPIView):
    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    serializer_class = OrgProjectSprintSerializer
    organization_url_kwarg = 'org_id'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Sprint.objects.none()
        return ProjectSprintService().listed(
            project_id=self.kwargs['project_id'],
        )


@extend_schema_view(
    get=extend_schema(
        operation_id='organizations_project_sprint_retrieve',
        summary="Read one of a project's sprints",
        responses={
            200: OrgProjectSprintDetailSerializer,
            403: OpenApiResponse(description='Caller cannot manage it.'),
            404: OpenApiResponse(description='No such sprint here.'),
        },
    ),
    delete=extend_schema(
        operation_id='organizations_project_sprint_destroy',
        summary='Delete an archived sprint',
        responses={
            204: OpenApiResponse(description='Gone.'),
            400: OpenApiResponse(description='Archive it first.'),
            403: OpenApiResponse(description='Caller cannot manage it.'),
        },
    ),
)
class ProjectSprintDetailView(RetrieveDestroyAPIView):
    """Read one sprint, or delete it outright.

    Deleting refuses while the sprint is live or finished — those
    have to be archived first, so their audit trail survives the
    decision to drop them."""

    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    serializer_class = OrgProjectSprintDetailSerializer
    organization_url_kwarg = 'org_id'
    lookup_url_kwarg = 'sprint_id'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Sprint.objects.none()
        # The same annotated queryset the list uses, so an opened
        # sprint and its row cannot disagree about its board.
        return ProjectSprintService().listed(
            project_id=self.kwargs['project_id'],
        )

    def destroy(self, request, *args, **kwargs):
        sprint = self.get_object()
        try:
            SprintService().delete_sprint(
                actor=ActorContext(user=request.user), sprint=sprint,
            )
        except SprintTransitionError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(status=http_status.HTTP_204_NO_CONTENT)


class ProjectSprintStateView(APIView):
    """Base for the two state moves — they differ by one service
    call, and everything else about them is the same lookup, the same
    gate and the same error translation."""

    permission_classes = [IsAuthenticated, CanManageProjectPermission]
    organization_url_kwarg = 'org_id'

    def _sprint(self, project_id, sprint_id) -> Sprint:
        from rest_framework.generics import get_object_or_404

        return get_object_or_404(
            ProjectSprintService().listed(project_id=project_id),
            id=sprint_id,
        )

    def _respond(self, sprint: Sprint) -> Response:
        return Response(OrgProjectSprintDetailSerializer(sprint).data)


@extend_schema(
    operation_id='organizations_project_sprint_archive',
    summary='Archive one of a project\'s sprints',
    request=None,
    responses={
        200: OrgProjectSprintDetailSerializer,
        403: OpenApiResponse(description='Caller cannot manage it.'),
    },
)
class ProjectSprintArchiveView(ProjectSprintStateView):
    """Put a sprint down. Reversible, and idempotent when it is
    already archived."""

    def post(self, request, org_id, project_id, sprint_id):
        sprint = self._sprint(project_id, sprint_id)
        updated = SprintService().archive_sprint(
            actor=ActorContext(user=request.user), sprint=sprint,
        )
        return self._respond(self._sprint(project_id, updated.id))


@extend_schema(
    operation_id='organizations_project_sprint_reopen',
    summary='Reopen an archived sprint',
    request=None,
    responses={
        200: OrgProjectSprintDetailSerializer,
        400: OpenApiResponse(description='Not archived, or one is live.'),
        403: OpenApiResponse(description='Caller cannot manage it.'),
    },
)
class ProjectSprintReopenView(ProjectSprintStateView):
    """Take a sprint back out of the archive — to `planned` when it
    never started, to `active` when it did."""

    def post(self, request, org_id, project_id, sprint_id):
        sprint = self._sprint(project_id, sprint_id)
        try:
            updated = SprintService().reopen_sprint(
                actor=ActorContext(user=request.user), sprint=sprint,
            )
        except SprintTransitionError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return self._respond(self._sprint(project_id, updated.id))
