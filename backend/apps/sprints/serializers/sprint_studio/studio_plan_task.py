from rest_framework import serializers

from apps.sprints.models import TaskDomain, TaskPriority
from apps.sprints.services.sprint_studio import PlannedTask

__all__ = ['StudioPlanTaskSerializer']


class StudioPlanTaskSerializer(serializers.Serializer):
    """`key` names the task within this save; `depends_on` lists the keys of
    the tasks it waits for."""

    key = serializers.CharField(max_length=64)
    id = serializers.UUIDField(required=False, allow_null=True)
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    priority = serializers.ChoiceField(choices=TaskPriority.choices, default=TaskPriority.MEDIUM)
    depends_on = serializers.ListField(child=serializers.CharField(max_length=64), required=False, default=list)
    assignee_user = serializers.IntegerField(required=False, allow_null=True, default=None)
    domain = serializers.ChoiceField(choices=TaskDomain.choices, default=TaskDomain.GENERIC)

    def to_planned(self, data: dict) -> PlannedTask:
        return PlannedTask(
            key=data['key'],
            id=str(data['id']) if data.get('id') else None,
            title=data['title'],
            description=data['description'],
            priority=data['priority'],
            depends_on=tuple(data['depends_on']),
            assignee_user_id=data['assignee_user'],
            domain=data['domain'],
        )
