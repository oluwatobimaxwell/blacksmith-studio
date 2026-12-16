from __future__ import annotations

from rest_framework import serializers

from apps.previews.models import PreviewRelease

__all__ = ['PreviewReleaseSerializer']


class PreviewReleaseSerializer(serializers.ModelSerializer):
    duration_seconds = serializers.IntegerField(allow_null=True, read_only=True)

    class Meta:
        model = PreviewRelease
        fields = [
            'id', 'commit_sha', 'branch', 'commit_message', 'commit_author', 'trigger', 'state',
            'error', 'created_at', 'started_at', 'finished_at', 'duration_seconds',
        ]
        read_only_fields = fields
