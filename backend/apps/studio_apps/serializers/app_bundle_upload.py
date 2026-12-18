"""`AppBundleUploadSerializer` — an uploaded bundle, to review before adding it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBundleUploadSerializer']


class AppBundleUploadSerializer(serializers.Serializer):
    upload = serializers.UUIDField()
