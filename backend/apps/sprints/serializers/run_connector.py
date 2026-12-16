"""`RunConnectorSerializer` — a connector a run's session loaded."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['RunConnectorSerializer']


class RunConnectorSerializer(serializers.Serializer):
    """A connector as it was named when the session loaded it."""

    name = serializers.CharField()
    catalogue_key = serializers.CharField(allow_blank=True)
