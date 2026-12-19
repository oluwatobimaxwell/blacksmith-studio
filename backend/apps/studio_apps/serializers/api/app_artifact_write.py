"""`AppArtifactWriteSerializer` — what an app may set on an artifact it makes or changes. Its type then checks the
content as for any artifact (`ProjectDocumentSerializer`)."""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.models import DocumentFormat

__all__ = ['AppArtifactWriteSerializer']


class AppArtifactWriteSerializer(serializers.Serializer):
    #: Its type, on making it; an artifact keeps its type.
    format = serializers.ChoiceField(choices=DocumentFormat.choices, required=False)
    title = serializers.CharField(max_length=200, required=False)
    summary = serializers.CharField(required=False, allow_blank=True)
    body = serializers.CharField(required=False, allow_blank=True)
    content = serializers.JSONField(required=False)
