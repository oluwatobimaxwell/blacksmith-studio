"""The kind of work a ticket is, changed on its own: `POST /tasks/<id>/domain/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import TaskSerializer
from apps.sprints.serializers.task_domain_input import TaskDomainInputSerializer
from apps.sprints.services import TaskMutationError, TaskService
from apps.sprints.views.sprint import _actor_from_request


class TaskDomainMixin:
    """For `TaskViewSet`. Open to whoever can see the task, as reassigning it is; the audit log records who changed
    it."""

    @extend_schema(request=TaskDomainInputSerializer, responses={200: TaskSerializer})
    @action(detail=True, methods=['post'], url_path='domain')
    def domain(self, request: Request, pk: str | None = None) -> Response:
        task = self.get_object()
        inp = TaskDomainInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        try:
            updated = TaskService().update_task(
                actor=_actor_from_request(request), task=task, domain=inp.validated_data['domain'],
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(TaskSerializer(updated, context=self.get_serializer_context()).data)
