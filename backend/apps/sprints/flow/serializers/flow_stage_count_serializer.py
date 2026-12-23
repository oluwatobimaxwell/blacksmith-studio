from rest_framework import serializers

from apps.sprints.flow.serializers.flow_limit_serializer import FlowLimitSerializer
from apps.sprints.models import TaskStatus


class FlowStageCountSerializer(serializers.Serializer):
    stage = serializers.ChoiceField(choices=TaskStatus.choices)
    count = serializers.IntegerField()
    limit = FlowLimitSerializer(allow_null=True, help_text='None for Backlog, Done and Maintain.')
    full = serializers.BooleanField()
