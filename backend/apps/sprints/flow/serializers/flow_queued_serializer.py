from rest_framework import serializers

from apps.sprints.models import TaskStatus


class FlowQueuedSerializer(serializers.Serializer):
    task_id = serializers.UUIDField()
    stage = serializers.ChoiceField(choices=TaskStatus.choices, help_text='The stage it waits to enter.')
    place = serializers.IntegerField(help_text='Its place in line, counted from 1.')
    asked_by_id = serializers.IntegerField(allow_null=True, help_text='Who asked for the move.')
    blocked = serializers.BooleanField(help_text='Passed over until it is unblocked.')
