"""The project's apps with tools or skills, asked of the backend when a session starts, as connectors are."""

from __future__ import annotations

import io
import json
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.app_servers import AppServers

URLOPEN = 'services.claude_code.server.connector_servers.urllib.request.urlopen'


class AppServersTests(SimpleTestCase):
    def test_should_add_each_app_as_a_server_on_the_gateway(self) -> None:
        roadmap = {
            'name': 'app-acme-roadmap',
            'title': 'Roadmap',
            'url': 'https://gate/t/agent/apps/acme.roadmap/mcp',
            'read_only_tools': ['list_plans', 'read_skill'],
        }
        answer = io.BytesIO(json.dumps({'apps': [roadmap]}).encode())

        with mock.patch(URLOPEN, return_value=answer) as urlopen:
            servers = AppServers('https://gate/t/agent').load()

        self.assertEqual(urlopen.call_args.args[0].full_url, 'https://gate/t/agent/apps')
        self.assertEqual(servers.servers(), {'app-acme-roadmap': {'type': 'http', 'url': roadmap['url']}})
        self.assertEqual(servers.allowed(), ['mcp__app-acme-roadmap'])
        self.assertEqual(
            servers.read_only(), ['mcp__app-acme-roadmap__list_plans', 'mcp__app-acme-roadmap__read_skill']
        )
        self.assertIn('## Apps', servers.prompt())
        self.assertIn('Roadmap (`app-acme-roadmap`)', servers.prompt())
