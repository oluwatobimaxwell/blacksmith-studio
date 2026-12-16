"""What a ticket's work cost in tokens and credits: `GET /tasks/<id>/usage/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.task_usage import TaskUsageSerializer
from apps.sprints.services.task_usage import TaskUsage


class TaskUsageMixin:
    """For `TaskViewSet`. Whoever can see the ticket can see what its work cost."""

    @extend_schema(responses={200: TaskUsageSerializer})
    @action(detail=True, methods=['get'], url_path='usage', pagination_class=None, filter_backends=[])
    def usage(self, request: Request, pk: str | None = None) -> Response:
        return Response(TaskUsageSerializer(TaskUsage().summary(self.get_object())).data)
