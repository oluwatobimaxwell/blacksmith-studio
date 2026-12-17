"""Take back accepting a ticket: `POST /tasks/<id>/reopen/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import TaskSerializer
from apps.sprints.services import TaskMutationError, TaskService
from apps.sprints.views.sprint import _actor_from_request
from apps.sprints.views.task_decision import TaskDecisionMixin


class TaskReopenMixin(TaskDecisionMixin):
    """For `TaskViewSet`. The ticket's owner, or whoever manages its project, as for accepting it."""

    @extend_schema(request=None, responses={200: TaskSerializer})
    @action(detail=True, methods=['post'], url_path='reopen')
    def reopen(self, request: Request, pk: str | None = None) -> Response:
        """Back to where it waited to be accepted, its checks kept, without asking for another review."""
        task = self._subject_to_decide(request)
        try:
            updated = TaskService().reopen(actor=_actor_from_request(request), task=task)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said, 'control': str(exc)}) from exc
        return Response(TaskSerializer(updated, context=self.get_serializer_context()).data)
