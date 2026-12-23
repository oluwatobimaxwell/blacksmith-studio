from rest_framework import serializers

from apps.sprints.models import FlowWaitReason


class FlowWaitSerializer(serializers.Serializer):
    task_id = serializers.UUIDField()
    user_id = serializers.IntegerField()
    reason = serializers.ChoiceField(choices=FlowWaitReason.choices)
    since = serializers.DateTimeField(help_text='When the ticket entered the stage it is in.')
