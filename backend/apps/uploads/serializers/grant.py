"""Asking for an upload, and the grant that comes back."""

from __future__ import annotations

from rest_framework import serializers

from apps.uploads.enums import UploadPurpose

__all__ = ['GrantUploadInputSerializer', 'UploadGrantSerializer']


class GrantUploadInputSerializer(serializers.Serializer):
    purpose = serializers.ChoiceField(choices=UploadPurpose.choices)
    #: The record the file is for, as the purpose names it.
    owner_id = serializers.CharField(max_length=64)
    name = serializers.CharField(max_length=255)
    content_type = serializers.CharField(max_length=128)
    size = serializers.IntegerField(min_value=1)


class UploadGrantSerializer(serializers.Serializer):
    upload_id = serializers.UUIDField(source='upload.pk')
    #: PUT the file here, with `headers`, before `expires_at`.
    put_url = serializers.URLField()
    headers = serializers.DictField(child=serializers.CharField())
    expires_at = serializers.DateTimeField()
