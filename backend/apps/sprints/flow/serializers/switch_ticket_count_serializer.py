from rest_framework import serializers

from apps.sprints.models import TaskStatus


class SwitchTicketCountSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=TaskStatus.choices)
    count = serializers.IntegerField()
