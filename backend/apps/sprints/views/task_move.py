"""A ticket onto another sprint of its project: `POST /tasks/<id>/move/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.sprints.models import Sprint
from apps.sprints.serializers import TaskSerializer
from apps.sprints.serializers.task_move_input import TaskMoveInputSerializer
from apps.sprints.services import SprintTransitionError, TaskMove
from apps.sprints.views.sprint import _actor_from_request


class TaskMoveMixin:
    """For `TaskViewSet`. Whoever plans the project's sprints, as carrying work over is."""

    @extend_schema(request=TaskMoveInputSerializer, responses={200: TaskSerializer})
    @action(detail=True, methods=['post'], url_path='move')
    def move(self, request: Request, pk: str | None = None) -> Response:
        """To the end of a sprint that is running or still to come, keeping its code, status and people."""
        task = self.get_object()
        project = task.sprint.project
        ProjectAccess.require_can_manage_sprints(request.user, project)
        inp = TaskMoveInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        target = Sprint.of_project(project, inp.validated_data['sprint_id'])
        if target is None:
            raise ValidationError({'sprint_id': 'That sprint is not on this project.'})
        try:
            TaskMove().move(actor=_actor_from_request(request), tasks=[task], target=target)
        except SprintTransitionError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(TaskSerializer(task, context=self.get_serializer_context()).data)
