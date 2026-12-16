from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import Sprint
from apps.sprints.serializers.sprint_studio.studio_task import StudioTaskSerializer

__all__ = ['SprintStudioSerializer']


class SprintStudioSerializer(serializers.ModelSerializer):
    """A sprint as the sprint plan reads it, for a sprint of any status.
    The same for every viewer: who may change it is the project's
    `can_manage_sprints`."""

    project_id = serializers.UUIDField(read_only=True)
    tasks = serializers.SerializerMethodField()

    class Meta:
        model = Sprint
        fields = [
            'id', 'project_id', 'number', 'code', 'name', 'goal', 'brief',
            'start_date', 'end_date', 'status', 'updated_at', 'tasks',
        ]
        read_only_fields = fields

    @extend_schema_field(StudioTaskSerializer(many=True))
    def get_tasks(self, obj: Sprint) -> list:
        return StudioTaskSerializer(obj.ordered_tasks().prefetch_related('dependencies'), many=True).data
