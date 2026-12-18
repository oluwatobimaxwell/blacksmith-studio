"""`AppHostingSerializer` — whether this server runs outside apps, and if not, why."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppHostingSerializer']


class AppHostingSerializer(serializers.Serializer):
    available = serializers.BooleanField()
    reason = serializers.CharField(allow_blank=True)
