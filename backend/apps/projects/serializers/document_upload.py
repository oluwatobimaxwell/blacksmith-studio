"""Files already uploaded, to keep as a project's docs."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['UploadDocumentsInputSerializer']


class UploadDocumentsInputSerializer(serializers.Serializer):
    project_id = serializers.UUIDField()
    #: Files put in the bucket for this project's docs, one doc each.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), min_length=1)
