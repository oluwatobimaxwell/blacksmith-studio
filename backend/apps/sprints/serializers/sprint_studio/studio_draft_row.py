from rest_framework import serializers

from apps.sprints.models import Sprint

__all__ = ['StudioDraftRowSerializer']


class StudioDraftRowSerializer(serializers.ModelSerializer):
    """One draft in the project's list: what a row shows, not the whole plan.
    `task_count` is annotated by `SprintStudio.drafts`."""

    task_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Sprint
        fields = ['id', 'number', 'name', 'goal', 'status', 'task_count', 'updated_at']
        read_only_fields = fields
