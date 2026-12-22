from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import SprintStatus


class SprintVelocitySerializer(serializers.Serializer):
    sprint_id = serializers.UUIDField()
    number = serializers.IntegerField()
    code = serializers.CharField()
    name = serializers.CharField()
    status = serializers.ChoiceField(choices=SprintStatus.choices)
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    planned = serializers.IntegerField()
    shipped = serializers.IntegerField()
