"""`AppTicketUpdateSerializer` — what an app may change on a ticket: its words, priority and status."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import TaskPriority
from apps.studio_apps.utils.app_ticket_status import APP_STATUS_CHOICES

__all__ = ['AppTicketUpdateSerializer']


class AppTicketUpdateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200, required=False)
    description = serializers.CharField(required=False, allow_blank=True)
    priority = serializers.ChoiceField(choices=TaskPriority.choices, required=False)
    status = serializers.ChoiceField(choices=APP_STATUS_CHOICES, required=False)
