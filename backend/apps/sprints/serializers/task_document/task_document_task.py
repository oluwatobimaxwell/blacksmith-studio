from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import Task

__all__ = ['TaskDocumentTaskSerializer']


class TaskDocumentTaskSerializer(serializers.ModelSerializer):
    """The task's own fields, with the ids of the tasks it waits on and of those that wait on it."""

    waits_on = serializers.SerializerMethodField()
    needed_by = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id', 'code', 'status', 'title', 'description', 'priority', 'domain', 'assignee_user',
            'waits_on', 'needed_by', 'needs_design_review',
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.ListField(child=serializers.UUIDField()))
    def get_waits_on(self, obj: Task) -> list[str]:
        return [str(pk) for pk in obj.dependencies.values_list('depends_on_id', flat=True)]

    @extend_schema_field(serializers.ListField(child=serializers.UUIDField()))
    def get_needed_by(self, obj: Task) -> list[str]:
        return [str(pk) for pk in obj.dependents.values_list('task_id', flat=True)]
