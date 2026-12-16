"""What `GET /tasks/mine/` is asked."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.services.tasks.my_tasks import MyTasks


class MyTasksQuerySerializer(serializers.Serializer):
    project_id = serializers.UUIDField(help_text='The project whose tickets to list.')
    state = serializers.ChoiceField(
        choices=[MyTasks.OPEN, MyTasks.DONE],
        required=False,
        help_text='Open or done tickets only. Both when omitted.',
    )
    sprint = serializers.ChoiceField(
        choices=['current'],
        required=False,
        help_text='`current`: only the sprint in progress.',
    )
    sprint_id = serializers.UUIDField(required=False, help_text='Only this sprint.')
    status = serializers.ChoiceField(
        choices=list(MyTasks.STATUSES[None]),
        required=False,
        help_text='Only tickets in this status.',
    )
