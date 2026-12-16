from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import Task

__all__ = ['StudioTaskSerializer']


class StudioTaskSerializer(serializers.ModelSerializer):
    """`depends_on` is the ids of the tasks it waits for, read from the
    `dependencies` the caller prefetched."""

    depends_on = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = ['id', 'code', 'title', 'description', 'priority', 'domain', 'status', 'order', 'assignee_user', 'depends_on']
        read_only_fields = fields

    @extend_schema_field(serializers.ListField(child=serializers.UUIDField()))
    def get_depends_on(self, obj: Task) -> list[str]:
        return [str(link.depends_on_id) for link in obj.dependencies.all()]
