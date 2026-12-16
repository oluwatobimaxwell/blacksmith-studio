"""Throw a ticket's sandbox away for a fresh one: `POST /tasks/<id>/sandbox/rebuild/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.sandbox_rebuild import SandboxRebuildSerializer
from apps.sprints.services import TaskMutationError, TaskRunService
from apps.sprints.views.sprint import _actor_from_request
from apps.sprints.views.task_decision import TaskDecisionMixin


class TaskSandboxRebuildMixin(TaskDecisionMixin):
    """For `TaskViewSet`. The ticket's owner, or whoever manages its project, as for ending a session."""

    @extend_schema(request=None, responses={200: SandboxRebuildSerializer})
    @action(detail=True, methods=['post'], url_path='sandbox/rebuild')
    def rebuild_sandbox(self, request: Request, pk: str | None = None) -> Response:
        task = self._subject_to_decide(request)
        try:
            outcome = TaskRunService().rebuild(actor=_actor_from_request(request), task=task)
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(SandboxRebuildSerializer({'outcome': outcome}).data)
