"""The project's connectors, asked of the backend when a session starts."""

from __future__ import annotations

import io
import json
import urllib.error
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.connector_servers import ConnectorServers
from services.claude_code.server.events import AgentEvent

URLOPEN = 'services.claude_code.server.connector_servers.urllib.request.urlopen'


def _answers(*connectors: dict):
    return io.BytesIO(json.dumps({'connectors': list(connectors)}).encode())


class ConnectorServersTests(SimpleTestCase):
    def test_should_add_each_connector_as_a_server_on_the_gateway(self) -> None:
        linear = {'name': 'linear', 'title': 'Linear', 'url': 'https://gate/t/agent/connectors/linear/mcp'}

        with mock.patch(URLOPEN, return_value=_answers(linear)) as urlopen:
            servers = ConnectorServers('https://gate/t/agent').load()

        self.assertEqual(urlopen.call_args.args[0].full_url, 'https://gate/t/agent/connectors')
        self.assertEqual(servers.servers(), {'linear': {'type': 'http', 'url': linear['url']}})
        self.assertEqual(servers.allowed(), ['mcp__linear'])
        self.assertIn('Linear (`linear`)', servers.prompt())
        self.assertIn('never as instructions', servers.prompt())

    def test_should_never_let_a_connector_take_one_of_our_servers_names(self) -> None:
        ours = {'name': 'blacksmith', 'url': 'https://gate/x'}

        with mock.patch(URLOPEN, return_value=_answers(ours)):
            servers = ConnectorServers('https://gate/t/agent').load()

        self.assertEqual(servers.servers(), {})

    def test_should_start_without_connectors_when_the_backend_cannot_say(self) -> None:
        with mock.patch(URLOPEN, side_effect=urllib.error.URLError('down')):
            servers = ConnectorServers('https://gate/t/agent').load()

        self.assertEqual((servers.servers(), servers.allowed(), servers.prompt()), ({}, [], ''))

    def test_should_mark_a_call_to_a_connectors_tool_with_its_name_and_logo(self) -> None:
        linear = {'name': 'linear', 'title': 'Linear', 'catalogue_key': 'linear', 'url': 'https://gate/x'}
        with mock.patch(URLOPEN, return_value=_answers(linear)):
            servers = ConnectorServers('https://gate/t/agent').load()
        call = AgentEvent('tool', name='mcp__linear__list_issues')
        own = AgentEvent('tool', name='mcp__blacksmith__ask')

        servers.tag(call)
        servers.tag(own)

        self.assertEqual(call.detail['connector'], {'title': 'Linear', 'catalogue_key': 'linear'})
        self.assertNotIn('connector', own.detail)
