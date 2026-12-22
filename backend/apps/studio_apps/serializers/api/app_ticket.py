"""`AppTicketSerializer` — a ticket as Studio's API gives it to apps."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import Task
from apps.studio_apps.services.app_ticket_status import AppTicketStatus
from apps.studio_apps.utils.app_ticket_status import APP_STATUS_CHOICES

__all__ = ['AppTicketSerializer']


class AppTicketSerializer(serializers.ModelSerializer):
    project = serializers.UUIDField(source='sprint.project_id', read_only=True)
    status = serializers.SerializerMethodField()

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

    @extend_schema_field(serializers.ChoiceField(choices=APP_STATUS_CHOICES))
    def get_status(self, task: Task) -> str:
        return AppTicketStatus.read(task.status)
