from rest_framework import serializers

from apps.sprints.serializers.task_link import TaskLinkSerializer
from apps.sprints.serializers.task_document.task_document_task import TaskDocumentTaskSerializer

__all__ = ['TaskDocumentSerializer']


class TaskDocumentSerializer(serializers.Serializer):
    """A task as its document reads it, with the sprint it is on and the other tasks there it can wait on. `task` is
    null for a task not written yet. `saved_at` is when the task was last saved, or when the page opened for a new
    one, so the page can tell what the EM wrote since."""

    project_id = serializers.UUIDField(source='sprint.project_id')
    sprint_id = serializers.UUIDField(source='sprint.id')
    sprint_name = serializers.CharField(source='sprint.name')
    sprint_status = serializers.CharField(source='sprint.status')
    saved_at = serializers.DateTimeField()
    task = TaskDocumentTaskSerializer(allow_null=True)
    others = TaskLinkSerializer(many=True)
