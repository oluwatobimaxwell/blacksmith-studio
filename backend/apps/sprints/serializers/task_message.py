"""The developer's messages in a ticket's chat, as the studio reads and writes them."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

from apps.sprints.models import TaskMessage
from apps.sprints.serializers.flow_asked import FlowAskedSerializer
from apps.sprints.serializers.task_message_attachment import TaskMessageAttachmentSerializer


class TaskMessageSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(read_only=True, allow_null=True)
    attachments = TaskMessageAttachmentSerializer(many=True, read_only=True)
    #: When Flow sent it to a stage's agent: what it asked, which the chat shows in place of the brief.
    flow = serializers.SerializerMethodField()

    class Meta:
        model = TaskMessage
        fields = ['id', 'body', 'attachments', 'author', 'run', 'delivered_at', 'created_at', 'flow']
        read_only_fields = fields

    @extend_schema_field(FlowAskedSerializer(allow_null=True))
    def get_flow(self, message: TaskMessage) -> dict | None:
        return message.flow or None


class PostTaskMessageInputSerializer(serializers.Serializer):
    #: Room for the words and the code and design notes they quote.
    body = serializers.CharField(max_length=16000, allow_blank=True, default='')
    #: Files already uploaded for this ticket's chat, sent with the message.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    #: Design notes the message passes on: each one's picture goes with it, for the teammate to look at.
    design_note_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
