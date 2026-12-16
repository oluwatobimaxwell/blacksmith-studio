"""A project's briefing, and the state of the next one."""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.models import ProjectBriefing

__all__ = ['ProjectBriefingSerializer', 'ProjectBriefingStateSerializer']


class ProjectBriefingSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectBriefing
        fields = ['id', 'body', 'generated_by_agent', 'created_at']
        read_only_fields = fields


class ProjectBriefingStateSerializer(serializers.Serializer):
    #: The newest briefing, or null before the first is written.
    briefing = ProjectBriefingSerializer(allow_null=True)
    #: Old enough, or missing, that the page should ask for a fresh one.
    is_stale = serializers.BooleanField()
    #: A fresh one is being written now.
    is_refreshing = serializers.BooleanField()
