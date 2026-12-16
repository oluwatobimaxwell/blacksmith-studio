"""The developer's messages in a ticket's chat, as the studio reads and writes them."""

from __future__ import annotations

from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

from apps.sprints.models import TaskMessage
from apps.sprints.serializers.task_message_attachment import TaskMessageAttachmentSerializer


class TaskMessageSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(read_only=True, allow_null=True)
    attachments = TaskMessageAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = TaskMessage
        fields = ['id', 'body', 'attachments', 'author', 'run', 'delivered_at', 'created_at']
        read_only_fields = fields


class PostTaskMessageInputSerializer(serializers.Serializer):
    #: Room for the words and the code and design notes they quote.
    body = serializers.CharField(max_length=16000, allow_blank=True, default='')
    #: Files already uploaded for this ticket's chat, sent with the message.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    #: Design notes the message passes on: each one's picture goes with it, for the teammate to look at.
    design_note_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
