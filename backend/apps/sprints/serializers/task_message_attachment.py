"""A file sent with a message in a ticket's chat."""

from __future__ import annotations

from rest_framework import serializers

from utils.stored_file_url_field import StoredFileUrlField

from apps.sprints.models import TaskMessageAttachment


class TaskMessageAttachmentSerializer(serializers.ModelSerializer):
    url = StoredFileUrlField(source='file')

    class Meta:
        model = TaskMessageAttachment
        fields = ['id', 'original_name', 'content_type', 'size', 'url']
        read_only_fields = fields
