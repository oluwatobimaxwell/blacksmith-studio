"""Adding a connector: kept only once its server has listed its tools; its credential sealed."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.sprints.services.__tests__._factories import seed_project, seed_user
from utils.secret_box import SecretBox

from apps.connectors.enums import ConnectorAuth, ToolSetting
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector
from apps.connectors.services import ConnectorService
from apps.connectors.__tests__._factories import seed_connector

LIST_TOOLS = 'apps.connectors.services.connector_service.McpClient.list_tools'
CHECK = 'apps.connectors.services.connector_service.ConnectorAddress.check'
SERVER_TOOLS = [
    {'name': 'list_issues', 'description': 'Lists issues.', 'annotations': {'readOnlyHint': True}},
    {'name': 'create_issue', 'description': 'Creates an issue.'},
]


class ConnectorServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.organization = seed_project(self.user).organization

    def _add(self, **fields):
        with patch(CHECK), patch(LIST_TOOLS, return_value=SERVER_TOOLS):
            return ConnectorService().add(organization=self.organization, actor=self.user, **{'name': 'Linear', 'url': 'https://mcp.linear.app/mcp', **fields})

    def test_should_keep_the_servers_tools_with_read_only_ones_on_and_the_rest_off(self) -> None:
        connector = self._add()

        self.assertEqual([tool['name'] for tool in connector.tools], ['list_issues', 'create_issue'])
        self.assertEqual(connector.setting_of('list_issues'), ToolSetting.ON)
        self.assertEqual(connector.setting_of('create_issue'), ToolSetting.OFF)

    def test_should_seal_a_shared_credential(self) -> None:
        connector = self._add(auth=ConnectorAuth.HEADER, header_name='Authorization', credential='Bearer s3cret')

        self.assertNotIn('s3cret', connector.sealed_credential)
        self.assertEqual(SecretBox.default().open(connector.sealed_credential), 'Bearer s3cret')

    def test_should_refuse_a_connector_whose_server_does_not_answer(self) -> None:
        with patch(CHECK), patch(LIST_TOOLS, side_effect=ConnectorRefused('unreachable')):
            with self.assertRaises(ConnectorRefused):
                ConnectorService().add(organization=self.organization, actor=self.user, name='Linear', url='https://x.example.com')

        self.assertFalse(Connector.objects.exists())

    def test_should_give_each_connector_its_own_slug_and_never_one_of_ours(self) -> None:
        first, second, ours = self._add(), self._add(), self._add(name='Blacksmith')

        self.assertEqual((first.slug, second.slug, ours.slug), ('linear', 'linear_2', 'blacksmith_2'))

    def test_should_keep_the_credential_when_a_change_leaves_it_out(self) -> None:
        connector = self._add(auth=ConnectorAuth.HEADER, header_name='Authorization', credential='Bearer s3cret')

        with patch(CHECK), patch(LIST_TOOLS, return_value=SERVER_TOOLS):
            ConnectorService().change(connector, name='Linear (team)')

        self.assertEqual(SecretBox.default().open(connector.sealed_credential), 'Bearer s3cret')

    def test_should_turn_a_tool_on(self) -> None:
        connector = seed_connector(self.organization)

        ConnectorService().set_tool(connector, 'create_issue', ToolSetting.ON)

        self.assertEqual(connector.setting_of('create_issue'), ToolSetting.ON)
