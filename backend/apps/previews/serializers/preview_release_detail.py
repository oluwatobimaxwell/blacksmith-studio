from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers.preview_release import PreviewReleaseSerializer

__all__ = ['PreviewReleaseDetailSerializer']


class PreviewReleaseDetailSerializer(PreviewReleaseSerializer):
    """One release with everything its build printed."""

    class Meta(PreviewReleaseSerializer.Meta):
        fields = [*PreviewReleaseSerializer.Meta.fields, 'build_log']
        read_only_fields = fields
