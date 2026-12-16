"""`NotificationCountsView` — aggregate badge counts the sidebar
renders. Per-row counts (per-channel unread, per-DM unread) stay
on their existing list endpoints; this view only composes the
"aggregate" numbers."""

from __future__ import annotations

from dataclasses import asdict

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.models import Project
from apps.projects.access import ProjectAccess

from apps.notifications.serializers import NotificationCountsSerializer
from apps.notifications.services import NotificationCountsService

PROJECT_ID_PARAM = OpenApiParameter(
    'project_id', str, OpenApiParameter.QUERY, description='Project to scope the counts to.', required=True,
)


class NotificationCountsView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationCountsSerializer

    @extend_schema(
        responses={200: NotificationCountsSerializer},
        parameters=[PROJECT_ID_PARAM],
    )
    def get(self, request: Request) -> Response:
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        # Defensive UUID check before we ever touch the DB. Stops a
        # bad query-string value (e.g. a stray path segment briefly
        # interpreted as a project_id by an FE read) from punching
        # through to `Project.objects.filter(pk=…)` and 500-ing on
        # UUID validation. 404 reads as "no such project" — same
        # answer the FE handles for a deleted project.
        if not _looks_like_uuid(project_id):
            raise NotFound("Project does not exist or isn't yours.")
        if not ProjectAccess.projects_for(request.user).filter(
            pk=project_id,
        ).exists():
            raise NotFound("Project does not exist or isn't yours.")
        return Response(self.serializer_class(self.counts(request.user, project_id)).data)

    def counts(self, user, project_id: str) -> dict:
        return asdict(NotificationCountsService().for_project(user=user, project_id=project_id))


def _looks_like_uuid(value: str) -> bool:
    from uuid import UUID
    try:
        UUID(value)
    except (TypeError, ValueError):
        return False
    return True
