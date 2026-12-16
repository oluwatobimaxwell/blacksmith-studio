"""A sign-in done: the connector, and the page to go back to."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ConnectorSignedInSerializer']


class ConnectorSignedInSerializer(serializers.Serializer):
    name = serializers.CharField(help_text='The connector signed in to.')
    return_to = serializers.CharField()
