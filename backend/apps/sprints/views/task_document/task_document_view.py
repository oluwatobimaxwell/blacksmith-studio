"""`TaskDocumentView` — what every task document endpoint shares."""

from __future__ import annotations

from typing import Any

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.sprints.models import Sprint, Task
from apps.sprints.serializers.task_document import TaskDocumentSerializer
from apps.sprints.services.task_document import TaskDocumentSnapshot
from apps.sprints.views.sprint_studio.studio_view import StudioView

__all__ = ['TaskDocumentView']


class TaskDocumentView(StudioView):
    """A task is reached through its project, like a sprint: anybody who is not a member gets a 404."""

    #: A task's sprint, the backlog among them: a new task can wait there.
    sprints = Sprint.with_backlog

    @staticmethod
    def task(request: Request, task_id: Any) -> Task:
        return get_object_or_404(
            Task.objects.filter(ProjectAccess.member_q(request.user, 'sprint__project'))
            .select_related('sprint', 'sprint__project'),
            pk=task_id,
        )

    @staticmethod
    def document(sprint: Sprint, task: Task | None = None, code: int = status.HTTP_200_OK) -> Response:
        return Response(TaskDocumentSerializer(TaskDocumentSnapshot.of(sprint, task)).data, status=code)
