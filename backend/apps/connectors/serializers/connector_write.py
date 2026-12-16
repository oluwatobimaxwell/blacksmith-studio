"""What adding or changing a connector takes."""

from __future__ import annotations

from rest_framework import serializers

from apps.connectors.enums import ConnectorAuth

__all__ = ['ConnectorWriteSerializer']


class ConnectorWriteSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=60)
    url = serializers.URLField(max_length=500)
    auth = serializers.ChoiceField(choices=ConnectorAuth.choices, default=ConnectorAuth.NONE)
    header_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    credential = serializers.CharField(
        required=False, allow_blank=True, write_only=True, trim_whitespace=True,
        help_text='Kept sealed and never shown again. Left out when changing a connector: the one kept stays.',
    )
    is_enabled = serializers.BooleanField(required=False)
