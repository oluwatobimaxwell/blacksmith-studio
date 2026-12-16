"""The tickets assigned to the caller: `GET /tasks/mine/?project_id=`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.sprints.serializers import MyTasksQuerySerializer, TaskSerializer
from apps.sprints.services import MyTasks


class TaskMineMixin:
    """For `TaskViewSet`: the caller's tickets on a project, open work
    first by urgency and then done work newest first, a page at a time.
    The viewset's `paginate_queryset` hangs each page's pull requests on
    it. The sidebar's view, open work in the sprint in progress, is kept
    current by the `mine` message on the caller's own channel, which
    carries its first page."""

    @extend_schema(
        responses={200: TaskSerializer(many=True)},
        parameters=[MyTasksQuerySerializer],
    )
    @action(detail=False, methods=['get'], url_path='mine', filter_backends=[])
    def mine(self, request: Request) -> Response:
        params = MyTasksQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        project = ProjectAccess.require_project(request.user, params.validated_data['project_id'])
        tasks = MyTasks().query(
            request.user.pk,
            project.pk,
            state=params.validated_data.get('state'),
            current_sprint=params.validated_data.get('sprint') == 'current',
            sprint_id=params.validated_data.get('sprint_id'),
            status=params.validated_data.get('status'),
        )
        page = self.paginate_queryset(tasks)
        return self.get_paginated_response(self.get_serializer(page, many=True).data)
