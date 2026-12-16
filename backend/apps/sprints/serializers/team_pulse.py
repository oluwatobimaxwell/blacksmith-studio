from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.serializers import ActorSerializer

from apps.sprints.services import TeamMemberPulse


class _CurrentTaskSerializer(serializers.Serializer):
    """Slim shape for the task on a member's plate right now — enough
    for the row's headline + a deeplink, no more."""
    id = serializers.UUIDField()
    code = serializers.CharField()
    title = serializers.CharField()
    status = serializers.CharField()


class TeamMemberPulseSerializer(serializers.Serializer):
    actor = serializers.SerializerMethodField()
    current_task = serializers.SerializerMethodField()
    last_active_at = serializers.DateTimeField(allow_null=True)

    @extend_schema_field(ActorSerializer(allow_null=True))
    def get_actor(self, obj: TeamMemberPulse) -> dict | None:
        return ActorSerializer().to_representation(obj.actor)

    @extend_schema_field(_CurrentTaskSerializer(allow_null=True))
    def get_current_task(self, obj: TeamMemberPulse) -> dict | None:
        task = obj.current_task
        if task is None:
            return None
        return _CurrentTaskSerializer({
            'id': task.id,
            'code': task.code,
            'title': task.title,
            'status': task.status,
        }).data
