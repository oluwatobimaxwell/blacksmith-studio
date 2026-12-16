"""A file the ticket's agent changed, as it stands on this machine: `GET /tasks/<id>/file-change/?path=`."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import TaskPrFileSerializer
from apps.sprints.services import TaskFileChangeService


class TaskFileChangeMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`: one changed file, read locally rather than from GitHub."""

    @extend_schema(
        parameters=[OpenApiParameter('path', str, OpenApiParameter.QUERY, required=True)],
        responses={200: TaskPrFileSerializer},
    )
    @action(detail=True, methods=['get'], url_path='file-change', pagination_class=None, filter_backends=[])
    def file_change(self, request: Request, pk: str | None = None) -> Response:
        """What the ticket's branch did to one file, from its sandbox, the agent's tree or the branch on disk."""
        task = self.get_object()
        path = request.query_params.get('path', '')
        if not path:
            raise ValidationError({'path': 'Say which file.'})
        change = TaskFileChangeService.change(task, path)
        if change is None:
            raise NotFound('This file has no change on this branch.')
        return Response(TaskPrFileSerializer(change).data)
