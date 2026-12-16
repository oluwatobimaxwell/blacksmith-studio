"""A file already uploaded, to take the place of an uploaded doc's file."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ReplaceDocumentFileInputSerializer']


class ReplaceDocumentFileInputSerializer(serializers.Serializer):
    #: Put in the bucket for this doc's project.
    upload_id = serializers.UUIDField()
