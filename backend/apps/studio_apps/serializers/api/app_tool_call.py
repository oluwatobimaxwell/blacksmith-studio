"""`AppToolCallSerializer`: a screen's call to one of its app's tools."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppToolCallSerializer']


class AppToolCallSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=64)
    arguments = serializers.DictField(required=False, default=dict)
