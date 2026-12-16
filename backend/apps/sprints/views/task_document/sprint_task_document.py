from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.task_document import TaskDocumentInputSerializer, TaskDocumentSerializer
from apps.sprints.services.task_document import TaskDocument
from apps.sprints.views.task_document.task_document_view import TaskDocumentView

__all__ = ['SprintTaskDocumentView']


class SprintTaskDocumentView(TaskDocumentView):
    """`/api/task-document/sprints/{sprint_id}/`: a new task's document on the sprint, and adding it."""

    @extend_schema(request=None, responses={200: TaskDocumentSerializer})
    def get(self, request: Request, sprint_id: str) -> Response:
        return self.document(self.sprint(request, sprint_id))

    @extend_schema(request=TaskDocumentInputSerializer, responses={201: TaskDocumentSerializer})
    def post(self, request: Request, sprint_id: str) -> Response:
        sprint = self.sprint(request, sprint_id)
        fields = TaskDocumentInputSerializer(data=request.data)
        fields.is_valid(raise_exception=True)
        task = self.attempt(lambda: TaskDocument().add(
            actor=self.actor(request), sprint=sprint, task=fields.to_planned(),
            needs_design_review=fields.design_review_choice(),
        ))
        return self.document(task.sprint, task, code=status.HTTP_201_CREATED)
