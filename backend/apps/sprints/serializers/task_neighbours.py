from rest_framework import serializers

from apps.sprints.serializers.task_link import TaskLinkSerializer

__all__ = ['TaskNeighboursSerializer']


class TaskNeighboursSerializer(serializers.Serializer):
    """The tickets either side of one on its board, as links: null at an end of it."""

    previous = TaskLinkSerializer(allow_null=True, read_only=True)
    next = TaskLinkSerializer(allow_null=True, read_only=True)
