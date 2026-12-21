"""`AppPublishRequestSerializer`: the version Publish is pressed with."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppPublishRequestSerializer']


class AppPublishRequestSerializer(serializers.Serializer):
    version = serializers.CharField(max_length=40)
