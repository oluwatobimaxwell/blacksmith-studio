from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import Task
from apps.sprints.serializers.task import TaskSerializer
from apps.sprints.serializers.task_neighbours import TaskNeighboursSerializer
from apps.sprints.services.tasks.task_neighbours import TaskNeighbours

__all__ = ['TaskDetailSerializer']


class TaskDetailSerializer(TaskSerializer):
    """One ticket at its own address: the ticket, and the tickets either side of it on its board, so it can step to
    them without loading the board."""

    neighbours = serializers.SerializerMethodField()

    class Meta(TaskSerializer.Meta):
        fields = [*TaskSerializer.Meta.fields, 'neighbours']
        read_only_fields = fields

    @extend_schema_field(TaskNeighboursSerializer)
    def get_neighbours(self, task: Task) -> dict:
        return TaskNeighboursSerializer(TaskNeighbours().of(task)).data
