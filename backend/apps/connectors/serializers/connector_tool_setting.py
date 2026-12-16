"""One tool's setting changed."""

from __future__ import annotations

from rest_framework import serializers

from apps.connectors.enums import ToolSetting

__all__ = ['ConnectorToolSettingSerializer']


class ConnectorToolSettingSerializer(serializers.Serializer):
    tool = serializers.CharField(max_length=200)
    setting = serializers.ChoiceField(choices=ToolSetting.choices)
