"""A connector's server must be on the public internet, over HTTPS."""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.services import ConnectorAddress

RESOLVE = 'utils.public_address.socket.getaddrinfo'


def _resolves_to(*addresses: str):
    return [(None, None, None, '', (address, 443)) for address in addresses]


@override_settings(CONNECTORS_ALLOW_PRIVATE_ADDRESSES=False)
class ConnectorAddressTests(SimpleTestCase):
    def test_should_answer_the_public_address_a_call_is_pinned_to(self) -> None:
        with patch(RESOLVE, return_value=_resolves_to('104.18.2.1')):
            self.assertEqual(ConnectorAddress.check('https://mcp.linear.app/mcp'), '104.18.2.1')

    def test_should_refuse_plain_http(self) -> None:
        with patch(RESOLVE, return_value=_resolves_to('104.18.2.1')), self.assertRaisesMessage(ConnectorRefused, 'https://'):
            ConnectorAddress.check('http://mcp.linear.app/mcp')

    def test_should_refuse_a_name_that_resolves_inside_our_network(self) -> None:
        for inside in ('10.0.0.5', '127.0.0.1', '169.254.169.254', '::1'):
            with self.subTest(inside), patch(RESOLVE, return_value=_resolves_to('104.18.2.1', inside)):
                with self.assertRaisesMessage(ConnectorRefused, 'could not be reached on the public internet'):
                    ConnectorAddress.check('https://sneaky.example.com/mcp')

    @override_settings(CONNECTORS_ALLOW_PRIVATE_ADDRESSES=True)
    def test_should_let_local_development_reach_this_computer(self) -> None:
        with patch(RESOLVE, return_value=_resolves_to('127.0.0.1')):
            self.assertEqual(ConnectorAddress.check('http://localhost:8123/mcp'), '')

    @override_settings(CONNECTORS_ALLOW_PRIVATE_ADDRESSES=True)
    def test_should_still_want_https_for_a_public_server_in_development(self) -> None:
        with patch(RESOLVE, return_value=_resolves_to('104.18.2.1')), self.assertRaisesMessage(ConnectorRefused, 'https://'):
            ConnectorAddress.check('http://mcp.linear.app/mcp')
