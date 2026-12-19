"""`DeveloperSignInCollectSerializer` — the CLI polling its sign-in."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeveloperSignInCollectSerializer']


class DeveloperSignInCollectSerializer(serializers.Serializer):
    device_code = serializers.CharField(max_length=128)
