from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.flow.serializers.flow_action_run_serializer import FlowActionRunSerializer
from apps.sprints.models import TaskStatus


class FlowTicketMoveSerializer(serializers.Serializer):
    """A Flow ticket's move from one stage to the next, with the stage actions it set off."""

    id = serializers.CharField(read_only=True)
    task_id = serializers.UUIDField(source='task.pk', read_only=True)
    task_code = serializers.CharField(source='task.code', read_only=True)
    from_status = serializers.ChoiceField(choices=TaskStatus.choices, read_only=True, allow_blank=True)
    to_status = serializers.ChoiceField(choices=TaskStatus.choices, read_only=True)
    at = serializers.DateTimeField(read_only=True)
    by_name = serializers.CharField(read_only=True, help_text='Who moved it; empty when Flow did.')
    runs = serializers.SerializerMethodField()
    stopped = serializers.CharField(
        read_only=True, help_text="Why the stage's agent stopped, while its part may be picked up again; else empty."
    )

    @extend_schema_field(FlowActionRunSerializer(many=True))
    def get_runs(self, move) -> list[dict]:
        return FlowActionRunSerializer(move.runs, many=True, context=self.context).data
