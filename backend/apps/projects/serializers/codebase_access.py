"""Wire shape for the codebase-access status panel + probe."""

from __future__ import annotations

from rest_framework import serializers

__all__ = [
    'CodebaseAccessStatusSerializer',
    'CodebaseProbeResultSerializer',
]


class CodebaseAccessStatusSerializer(serializers.Serializer):
    repo_linked = serializers.BooleanField()
    app_installed = serializers.BooleanField()
    snapshot_state = serializers.ChoiceField(
        choices=['missing', 'pending', 'ready', 'failed'],
    )
    captured_at = serializers.DateTimeField(allow_null=True)
    commit_sha = serializers.CharField(allow_blank=True)
    branch = serializers.CharField(allow_blank=True)
    failure_reason = serializers.CharField(allow_blank=True)
    is_ready = serializers.BooleanField()


class _CodebaseProbeEntrySerializer(serializers.Serializer):
    name = serializers.CharField()
    type = serializers.ChoiceField(choices=['file', 'dir'])
    size_bytes = serializers.IntegerField(allow_null=True, required=False)


class CodebaseProbeResultSerializer(serializers.Serializer):
    ok = serializers.BooleanField()
    reason = serializers.CharField()
    message = serializers.CharField(allow_blank=True)
    entries = _CodebaseProbeEntrySerializer(many=True)
    total = serializers.IntegerField(min_value=0)
