"""`AppBundleInputSerializer` — the uploaded bundle to take into the workspace."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBundleInputSerializer']


class AppBundleInputSerializer(serializers.Serializer):
    upload = serializers.UUIDField()
