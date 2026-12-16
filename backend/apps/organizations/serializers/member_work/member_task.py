"""One task as the members pages show it."""

from __future__ import annotations

from rest_framework import serializers

from apps.sprints.models import TaskStatus


class MemberTaskSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    code = serializers.CharField()
    title = serializers.CharField()
    status = serializers.ChoiceField(choices=TaskStatus.choices)
    project_id = serializers.UUIDField()
    project_name = serializers.CharField()
    sprint_id = serializers.UUIDField()
    completed_at = serializers.DateTimeField(allow_null=True)
