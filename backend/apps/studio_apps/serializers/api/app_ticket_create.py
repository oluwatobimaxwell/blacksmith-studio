"""`AppTicketCreateSerializer` — a ticket an app makes, on a sprint of its project."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import Sprint, TaskPriority

__all__ = ['AppTicketCreateSerializer']


class AppTicketCreateSerializer(serializers.Serializer):
    """`sprint` is one of the project the context names; any other is not found, as it is to the app."""

    sprint = serializers.PrimaryKeyRelatedField(queryset=Sprint.with_backlog.none())
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    priority = serializers.ChoiceField(choices=TaskPriority.choices, required=False)

    def get_fields(self):
        fields = super().get_fields()
        project = self.context.get('project')
        if project is not None:
            fields['sprint'].queryset = Sprint.with_backlog.filter(project=project)
        return fields
