"""Members signing in to a connector's service with their own accounts, and their chats' agents calling it as them."""

from __future__ import annotations

import json
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone

from apps.sprints.services.__tests__._factories import seed_project, seed_user
from apps.organizations.__tests__.factories import make_user
from utils.secret_box import SecretBox

from apps.connectors.enums import ConnectorAuth
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector, ConnectorAccount
from apps.connectors.services import ConnectorSignIn, McpGateway
from apps.connectors.services.mcp_reply import McpReply
from apps.connectors.services.oauth_discovery import OAuthDiscovery
from apps.connectors.services.pinned_http import PinnedHttp
from apps.connectors.__tests__._factories import TOOLS, seed_connector

MCP = 'https://mcp.service.com/mcp'
METADATA = {
    'authorization_endpoint': 'https://mcp.service.com/authorize', 'token_endpoint': 'https://mcp.service.com/token',
    'registration_endpoint': 'https://mcp.service.com/register', 'code_challenge_methods_supported': ['S256'],
    'token_endpoint_auth_methods_supported': ['client_secret_basic', 'none'], 'scopes_supported': ['default', 'offline_access'],
}
LISTED = [{'name': 'search', 'description': 'Searches.', 'annotations': {'readOnlyHint': True}, 'inputSchema': {'type': 'object'}}]


def _answer(status: int, body=None, headers=None):
    return SimpleNamespace(status_code=status, headers=headers or {}, json=lambda: body, text=json.dumps(body))


class FakeService:
    """The service's side: its MCP server asking to sign in, its metadata, registration and tokens."""

    def __init__(self, *, resource_metadata: bool = True) -> None:
        self.resource_metadata = resource_metadata
        self.token_forms: list[dict] = []

    def __call__(self, method: str, url: str, *, headers=None, data=None, timeout=None):
        if method == 'POST' and url == MCP:
            named = ', resource_metadata="https://mcp.service.com/.well-known/oauth-protected-resource/mcp"' if self.resource_metadata else ''
            return _answer(401, {}, {'www-authenticate': f'Bearer realm="OAuth"{named}, scope="default"'})
        if url == 'https://mcp.service.com/.well-known/oauth-protected-resource/mcp' and self.resource_metadata:
            return _answer(200, {'resource': MCP, 'authorization_servers': ['https://mcp.service.com']})
        if url == 'https://mcp.service.com/.well-known/oauth-authorization-server':
            return _answer(200, METADATA)
        if url == METADATA['registration_endpoint']:
            return _answer(201, {'client_id': 'client-1', 'token_endpoint_auth_method': 'none'})
        if url == METADATA['token_endpoint']:
            self.token_forms.append(data)
            return _answer(200, {'access_token': f"access-{len(self.token_forms)}", 'refresh_token': 'refresh-1', 'expires_in': 3600})
        return _answer(404, None)


@override_settings(TEAM_APP_URL='https://team.test', CONNECTORS_ALLOW_PRIVATE_ADDRESSES=False)
class DiscoveryTests(TestCase):
    def test_should_find_where_members_sign_in_from_the_servers_own_metadata(self) -> None:
        with patch.object(PinnedHttp, 'request', FakeService()), patch('apps.connectors.services.connector_address.PublicAddress.of', return_value='1.2.3.4'):
            server = OAuthDiscovery().find(MCP, name='Service')

        self.assertEqual((server.authorize_url, server.registration_url, server.resource), (METADATA['authorization_endpoint'], METADATA['registration_endpoint'], MCP))
        self.assertEqual(server.scope, 'default offline_access')

    def test_should_fall_back_to_the_servers_origin_when_it_names_no_metadata(self) -> None:
        with patch.object(PinnedHttp, 'request', FakeService(resource_metadata=False)), patch('apps.connectors.services.connector_address.PublicAddress.of', return_value='1.2.3.4'):
            server = OAuthDiscovery().find(MCP, name='Service')

        self.assertEqual(server.token_url, METADATA['token_endpoint'])


@override_settings(TEAM_APP_URL='https://team.test', CONNECTORS_ALLOW_PRIVATE_ADDRESSES=False)
class SignInTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.admin = seed_user()
        self.project = seed_project(self.admin)
        self.service = FakeService()
        self.patches = [
            patch.object(PinnedHttp, 'request', self.service),
            patch('apps.connectors.services.connector_address.PublicAddress.of', return_value='1.2.3.4'),
            patch('apps.connectors.services.mcp_client.McpClient.list_tools', return_value=LISTED),
        ]
        for each in self.patches:
            each.start()
            self.addCleanup(each.stop)

    def _start(self) -> dict:
        link = ConnectorSignIn().start_add(organization=self.project.organization, actor=self.admin, name='Service', url=MCP, return_to='/ws/settings')
        return {key: values[0] for key, values in parse_qs(urlsplit(link).query).items()}

    def test_should_send_the_admin_to_sign_in_with_a_registered_client_and_pkce(self) -> None:
        query = self._start()

        self.assertEqual(query['client_id'], 'client-1')
        self.assertEqual(query['redirect_uri'], 'https://team.test/connectors/callback')
        self.assertEqual((query['code_challenge_method'], query['resource']), ('S256', MCP))
        self.assertFalse(Connector.objects.exists())

    def test_should_keep_the_connector_and_the_admins_account_once_signed_in(self) -> None:
        state = self._start()['state']

        connector, back = ConnectorSignIn().finish(self.admin, state=state, code='code-1')

        self.assertEqual((connector.auth, connector.tools[0]['name'], back), (ConnectorAuth.OAUTH, 'search', '/ws/settings'))
        account = ConnectorAccount.objects.get(connector=connector, user=self.admin)
        self.assertEqual(SecretBox.default().open(account.sealed_access_token), 'access-1')
        self.assertIn('code_verifier', self.service.token_forms[0])

    def test_should_not_let_anyone_else_finish_a_sign_in(self) -> None:
        state = self._start()['state']

        with self.assertRaises(ConnectorRefused):
            ConnectorSignIn().finish(make_user('other@example.com'), state=state, code='code-1')

    def test_should_refresh_a_token_about_to_run_out(self) -> None:
        connector, _ = ConnectorSignIn().finish(self.admin, state=self._start()['state'], code='code-1')
        ConnectorAccount.objects.filter(connector=connector).update(expires_at=timezone.now() + timedelta(seconds=5))

        token = ConnectorSignIn().token_for(connector, self.admin)

        self.assertEqual(token, 'access-2')
        self.assertEqual(self.service.token_forms[1]['grant_type'], 'refresh_token')


class SignedInGatewayTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        tools = [{**tool, 'input_schema': {'type': 'object'}} for tool in TOOLS]
        self.connector = seed_connector(
            self.project.organization, auth=ConnectorAuth.OAUTH, tools=tools,
            oauth={'token_url': 'https://x/token', 'client_id': 'c', 'token_auth': 'none'},
        )

    def _relay(self, message: dict):
        return McpGateway(self.connector, project=self.project, actor=self.owner).relay(message, session_id='s1')

    def test_should_tell_the_agent_how_its_owner_signs_in_when_they_have_not(self) -> None:
        answer = self._relay({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': 'list_issues'}})

        self.assertTrue(answer.body['result']['isError'])
        self.assertIn('Connectors button', answer.body['result']['content'][0]['text'])

    def test_should_still_list_its_tools_when_its_owner_has_not_signed_in(self) -> None:
        answer = self._relay({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'})

        self.assertEqual([tool['name'] for tool in answer.body['result']['tools']], ['list_issues'])

    def test_should_call_the_server_as_the_chats_owner(self) -> None:
        box = SecretBox.default()
        ConnectorAccount.objects.create(connector=self.connector, user=self.owner, sealed_access_token=box.seal('owner-token'))
        result = {'jsonrpc': '2.0', 'id': 1, 'result': {'content': []}}

        with patch('apps.connectors.services.mcp_gateway.McpClient') as client:
            client.return_value.post.return_value = McpReply(200, [result], 's1')
            self._relay({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': 'list_issues'}})

        self.assertEqual(client.call_args.kwargs['token'], 'owner-token')


@override_settings(TEAM_APP_URL='https://team.test')
class AccountViewTests(TestCase):
    def setUp(self) -> None:
        from rest_framework.test import APIClient

        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.connector = seed_connector(
            self.project.organization, auth=ConnectorAuth.OAUTH,
            oauth={'authorize_url': 'https://svc/authorize', 'token_url': 'https://svc/token', 'client_id': 'c', 'resource': MCP},
        )
        self.client = APIClient()
        self.client.force_authenticate(self.owner)
        self.url = f'/api/projects/{self.project.pk}/connectors/{self.connector.pk}/account/'

    def test_should_send_a_member_to_sign_in_with_their_own_account(self) -> None:
        link = self.client.post(self.url, {'return_to': '/chat'}, format='json').json()['authorize_url']

        self.assertTrue(link.startswith('https://svc/authorize?'))

    def test_should_sign_a_member_out(self) -> None:
        ConnectorAccount.objects.create(connector=self.connector, user=self.owner, sealed_access_token=SecretBox.default().seal('t'))

        self.assertEqual(self.client.delete(self.url).status_code, 204)
        self.assertFalse(ConnectorAccount.objects.exists())
