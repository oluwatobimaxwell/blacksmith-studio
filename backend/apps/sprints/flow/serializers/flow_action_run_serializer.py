from rest_framework import serializers

from apps.sprints.models import FlowActionRun, TaskStatus


class FlowActionRunSerializer(serializers.ModelSerializer):
    """One run of a Flow stage action, as a ticket's lifecycle shows it."""

    task_id = serializers.UUIDField(read_only=True)
    stage = serializers.ChoiceField(
        choices=TaskStatus.choices, read_only=True, help_text='The stage whose action it is.'
    )
    chat_id = serializers.UUIDField(
        read_only=True, allow_null=True, help_text="An agent's chat, where its work streams."
    )

    class Meta:
        model = FlowActionRun
        fields = [
            'id',
            'task_id',
            'stage',
            'moment',
            'from_status',
            'to_status',
            'action',
            'kind',
            'summary',
            'status',
            'chat_id',
            'created_at',
            'started_at',
            'finished_at',
        ]
        read_only_fields = fields
