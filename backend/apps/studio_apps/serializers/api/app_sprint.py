"""`AppSprintSerializer` — a sprint as Studio's API gives it to apps, to read its tickets or add one."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import Sprint

__all__ = ['AppSprintSerializer']


class AppSprintSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sprint
        fields = ['id', 'code', 'name', 'goal', 'status', 'is_backlog', 'start_date', 'end_date']
        read_only_fields = fields
