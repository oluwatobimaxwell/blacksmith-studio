"""`PreviewShotSerializer` — a screenshot an agent took, as a stored file the chat can open."""

from __future__ import annotations

from rest_framework import serializers

from utils.stored_file_url_field import StoredFileUrlField

__all__ = ['PreviewShotSerializer']


class PreviewShotSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    original_name = serializers.CharField(source='name', read_only=True)
    content_type = serializers.CharField(read_only=True)
    size = serializers.IntegerField(read_only=True)
    url = StoredFileUrlField(source='key')
