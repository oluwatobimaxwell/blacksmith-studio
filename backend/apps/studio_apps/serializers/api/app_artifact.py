"""`AppArtifactSerializer` — one artifact as Studio's API gives it to apps, with its body."""

from __future__ import annotations

from apps.studio_apps.serializers.api.app_artifact_summary import AppArtifactSummarySerializer

__all__ = ['AppArtifactSerializer']


class AppArtifactSerializer(AppArtifactSummarySerializer):
    class Meta(AppArtifactSummarySerializer.Meta):
        fields = [*AppArtifactSummarySerializer.Meta.fields, *AppArtifactSummarySerializer.HEAVY]
        read_only_fields = fields
