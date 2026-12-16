"""Which branch, on the feature environment: to take down."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['FeatureBranchSerializer']


class FeatureBranchSerializer(serializers.Serializer):
    branch = serializers.CharField(max_length=255, allow_blank=True)
