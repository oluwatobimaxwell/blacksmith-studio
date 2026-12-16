from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.task_document import TaskDocumentInputSerializer, TaskDocumentSerializer
from apps.sprints.services.task_document import TaskDocument
from apps.sprints.views.task_document.task_document_view import TaskDocumentView

__all__ = ['TaskDocumentDetailView']


class TaskDocumentDetailView(TaskDocumentView):
    """`/api/task-document/{task_id}/`: a task's document, and saving it whole."""

    @extend_schema(request=None, responses={200: TaskDocumentSerializer})
    def get(self, request: Request, task_id: str) -> Response:
        task = self.task(request, task_id)
        return self.document(task.sprint, task)

    @extend_schema(request=TaskDocumentInputSerializer, responses={200: TaskDocumentSerializer})
    def put(self, request: Request, task_id: str) -> Response:
        task = self.task(request, task_id)
        fields = TaskDocumentInputSerializer(data=request.data)
        fields.is_valid(raise_exception=True)
        saved = self.attempt(
            lambda: TaskDocument().save(
                actor=self.actor(request), task=task, planned=fields.to_planned(str(task.pk)),
                needs_design_review=fields.design_review_choice(),
            ),
        )
        return self.document(saved.sprint, saved)
