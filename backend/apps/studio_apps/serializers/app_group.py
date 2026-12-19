"""`AppGroupSerializer` — an outside app's tab as its manifest declares it: its label, hint, launcher section and icon."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppGroupSerializer']


class AppGroupSerializer(serializers.Serializer):
    label = serializers.CharField()
    hint = serializers.CharField()
    section = serializers.CharField()
    icon = serializers.CharField()
