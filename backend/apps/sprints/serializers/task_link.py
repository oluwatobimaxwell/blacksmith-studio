from rest_framework import serializers

from apps.sprints.models import Task

__all__ = ['TaskLinkSerializer']


class TaskLinkSerializer(serializers.ModelSerializer):
    """Another task on the sprint, as a link to it reads: enough to name it, say where it stands, and go to it."""

    class Meta:
        model = Task
        fields = ['id', 'code', 'title', 'status']
        read_only_fields = fields
