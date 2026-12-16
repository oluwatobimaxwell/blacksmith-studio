"""Connecting your own account to a connector."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ConnectorAccountStartSerializer']


class ConnectorAccountStartSerializer(serializers.Serializer):
    return_to = serializers.CharField(max_length=500, help_text='The team app page to come back to.')
