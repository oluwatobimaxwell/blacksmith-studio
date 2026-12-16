"""The backend's calls to a connector's server: pinned to the address checked, and still for the site the URL names."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from apps.connectors.services import McpClient

CHECK = 'apps.connectors.services.pinned_http.ConnectorAddress.check'
SESSION = 'apps.connectors.services.pinned_http.PinnedSessions.for_address'


class McpClientTests(SimpleTestCase):
    def _post(self, address: str):
        session = MagicMock()
        session.request.return_value = SimpleNamespace(status_code=200, headers={'content-type': 'application/json'}, text='{"jsonrpc":"2.0","id":1,"result":{}}')
        connector = SimpleNamespace(pk='c1', url='https://mcp.deepwiki.com/mcp', auth='none', sealed_credential='', header_name='')
        with patch(CHECK, return_value=address), patch(SESSION, return_value=session) as session_for:
            McpClient(connector).post({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'})
        return session_for, session.request.call_args.kwargs['headers']

    def test_should_dial_the_checked_address_and_name_the_site_in_the_host_header(self) -> None:
        session_for, headers = self._post('35.82.178.69')

        session_for.assert_called_once_with('35.82.178.69')
        self.assertEqual(headers['Host'], 'mcp.deepwiki.com')

    def test_should_leave_the_host_alone_for_a_server_development_reaches_by_name(self) -> None:
        _, headers = self._post('')

        self.assertNotIn('Host', headers)
