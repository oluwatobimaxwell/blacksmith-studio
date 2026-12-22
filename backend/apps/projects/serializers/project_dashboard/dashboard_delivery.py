from __future__ import annotations

from rest_framework import serializers

from apps.projects.serializers.project_dashboard.sprint_velocity import SprintVelocitySerializer


class DashboardDeliverySerializer(serializers.Serializer):
    sprints_completed = serializers.IntegerField()
    tasks_planned = serializers.IntegerField()
    tasks_shipped = serializers.IntegerField()
    velocity = SprintVelocitySerializer(many=True)
