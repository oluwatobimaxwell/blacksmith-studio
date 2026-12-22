from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import TaskStatus


class StageTimeSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=TaskStatus.choices)
    median_hours = serializers.FloatField()
    p90_hours = serializers.FloatField()
    sample_size = serializers.IntegerField()
