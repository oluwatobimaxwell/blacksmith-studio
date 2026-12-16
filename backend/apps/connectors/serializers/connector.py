"""A connector as its workspace's admins see it: never its credential, only whether it has one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.connectors.enums import ConnectorAuth, ToolSetting
from apps.connectors.models import Connector
from apps.connectors.services import ToolCatalogue

__all__ = ['ConnectorSerializer', 'ConnectorToolSerializer']


class ConnectorToolSerializer(serializers.Serializer):
    name = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    read_only = serializers.BooleanField(help_text='The server says the tool only reads.')
    setting = serializers.ChoiceField(choices=ToolSetting.choices)


class ConnectorSerializer(serializers.ModelSerializer):
    auth = serializers.ChoiceField(choices=ConnectorAuth.choices)
    has_credential = serializers.SerializerMethodField(help_text='A shared credential is kept for it.')
    is_connected = serializers.SerializerMethodField(help_text='You have signed in to it with your own account.')
    tools = serializers.SerializerMethodField()

    class Meta:
        model = Connector
        fields = [
            'id', 'name', 'slug', 'url', 'catalogue_key', 'auth', 'header_name', 'has_credential', 'is_connected', 'tools', 'tools_listed_at',
            'is_enabled', 'created_at',
        ]
        read_only_fields = fields

    def get_is_connected(self, connector: Connector) -> bool:
        from apps.connectors.services import ConnectorSignIn

        request = self.context.get('request')
        return ConnectorSignIn.is_connected(connector, getattr(request, 'user', None))

    def get_has_credential(self, connector: Connector) -> bool:
        return bool(connector.sealed_credential)

    @extend_schema_field(ConnectorToolSerializer(many=True))
    def get_tools(self, connector: Connector) -> list[dict]:
        return ConnectorToolSerializer(ToolCatalogue.shown(connector), many=True).data
