"""`AppItemSerializer`: one tool or skill an outside app adds, for its page."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppItemSerializer']


class AppItemSerializer(serializers.Serializer):
    name = serializers.CharField(read_only=True)
    description = serializers.CharField(read_only=True)
