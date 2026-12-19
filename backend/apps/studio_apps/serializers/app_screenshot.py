"""`AppScreenshotSerializer` — one of an outside app's screenshots, where its origin serves it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppScreenshotSerializer']


class AppScreenshotSerializer(serializers.Serializer):
    url = serializers.CharField(read_only=True)
    caption = serializers.CharField(read_only=True)
