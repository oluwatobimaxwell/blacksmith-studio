from rest_framework import serializers

from apps.sprints.models import FlowActionRun, TaskStatus


class FlowActionRunSerializer(serializers.ModelSerializer):
    """One run of a Flow stage action, as a ticket's lifecycle shows it. An agent's chat is its person's alone
    (`ChatPrivacy`): `chat_id` is given only to them, named as `viewer` in the context, and to nobody when none is,
    as on the project's shared channel."""

    task_id = serializers.UUIDField(read_only=True)
    stage = serializers.ChoiceField(
        choices=TaskStatus.choices, read_only=True, help_text='The stage whose action it is.'
    )
    chat_id = serializers.UUIDField(
        read_only=True, allow_null=True, help_text="An agent's chat, where its work streams: only for its person."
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
            'message',
        ]
        read_only_fields = fields

    def to_representation(self, instance: FlowActionRun) -> dict:
        data = super().to_representation(instance)
        viewer = self.context.get('viewer')
        if instance.chat_id and (viewer is None or instance.chat.user_id != viewer.pk):
            data['chat_id'] = None
        return data
