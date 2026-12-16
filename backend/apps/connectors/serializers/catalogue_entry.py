"""A built-in service as the add-a-connector dialog offers it."""

from __future__ import annotations

from rest_framework import serializers

from apps.connectors.enums import ConnectorAuth

__all__ = ['CatalogueEntrySerializer', 'CatalogueAddSerializer']


class CatalogueEntrySerializer(serializers.Serializer):
    key = serializers.CharField()
    name = serializers.CharField()
    description = serializers.CharField()
    url = serializers.CharField(allow_blank=True)
    auth = serializers.ChoiceField(choices=ConnectorAuth.choices)
    key_label = serializers.CharField(allow_blank=True, help_text='What the key is called where the service makes it.')
    key_url = serializers.CharField(allow_blank=True, help_text='Where the service makes it.')
    key_hint = serializers.CharField(allow_blank=True)
    available = serializers.BooleanField(help_text='False for a service that cannot be connected yet.')


class CatalogueAddSerializer(serializers.Serializer):
    credential = serializers.CharField(required=False, allow_blank=True, write_only=True, help_text='The key, bare: the scheme is added.')
