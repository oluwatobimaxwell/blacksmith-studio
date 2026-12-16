"""Starting to add a connector its members sign in to."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ConnectorSignInStartSerializer']


class ConnectorSignInStartSerializer(serializers.Serializer):
    """A built-in service by `catalogue_key`, or a server of the workspace's own by `name` and `url`."""

    catalogue_key = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(max_length=60, required=False, allow_blank=True)
    url = serializers.URLField(max_length=500, required=False, allow_blank=True)
    return_to = serializers.CharField(max_length=500, help_text='The team app page to come back to.')
