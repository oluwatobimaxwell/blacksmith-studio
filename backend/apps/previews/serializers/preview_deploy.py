from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewDeploySerializer']


class PreviewDeploySerializer(serializers.Serializer):
    """Empty deploys the default branch's head; `release` builds that
    release's commit again."""

    release = serializers.UUIDField(required=False)
