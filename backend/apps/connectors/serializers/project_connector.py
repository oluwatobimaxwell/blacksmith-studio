"""A workspace connector as a project sees it: what it is and whether the project has it on."""

from __future__ import annotations

from rest_framework import serializers

from apps.connectors.enums import ConnectorAuth
from apps.connectors.models import Connector

__all__ = ['ProjectConnectorSerializer', 'ProjectConnectorToggleSerializer']


class ProjectConnectorSerializer(serializers.ModelSerializer):
    """`is_enabled` is the project's, read off `is_on_for_project` (`ProjectConnectors.of`); `workspace_enabled` the
    workspace's."""

    tools_on = serializers.IntegerField(read_only=True, help_text='How many of its tools the agent may call.')
    tools_total = serializers.SerializerMethodField()
    workspace_enabled = serializers.BooleanField(source='is_enabled', read_only=True, help_text='Switched off for the whole workspace: nothing can call it.')
    is_enabled = serializers.BooleanField(source='is_on_for_project', read_only=True, help_text='This project has it on.')
    auth = serializers.ChoiceField(choices=ConnectorAuth.choices, read_only=True)
    is_connected = serializers.SerializerMethodField(help_text='You have signed in to it with your own account.')

    class Meta:
        model = Connector
        fields = [
            'id', 'name', 'slug', 'catalogue_key', 'url', 'auth', 'is_connected', 'tools_on', 'tools_total', 'workspace_enabled', 'is_enabled',
        ]
        read_only_fields = fields

    def get_is_connected(self, connector: Connector) -> bool:
        from apps.connectors.services import ConnectorSignIn

        request = self.context.get('request')
        return ConnectorSignIn.is_connected(connector, getattr(request, 'user', None))

    def get_tools_total(self, connector: Connector) -> int:
        return len(connector.tools)


class ProjectConnectorToggleSerializer(serializers.Serializer):
    is_enabled = serializers.BooleanField()
