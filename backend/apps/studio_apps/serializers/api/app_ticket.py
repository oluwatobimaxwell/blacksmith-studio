"""`AppTicketSerializer` — a ticket as Studio's API gives it to apps."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import Task

__all__ = ['AppTicketSerializer']


class AppTicketSerializer(serializers.ModelSerializer):
    project = serializers.UUIDField(source='sprint.project_id', read_only=True)

    class Meta:
        model = Task
        fields = [
            'id',
            'code',
            'title',
            'description',
            'status',
            'priority',
            'sprint',
            'project',
            'assignee_user',
            'due_date',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields
