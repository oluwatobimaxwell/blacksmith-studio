"""A project's running sprint as the work overview shows it."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.utils.enums.sprint_health import SprintHealth


class WorkSprintSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    number = serializers.IntegerField()
    end_date = serializers.DateField(allow_null=True)
    health = serializers.ChoiceField(choices=SprintHealth.choices, allow_null=True)
    tasks_done = serializers.IntegerField()
    tasks_total = serializers.IntegerField()
