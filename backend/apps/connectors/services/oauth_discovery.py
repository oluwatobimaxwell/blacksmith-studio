"""`OAuthDiscovery` — how a connector's service has its members sign in, found the way the MCP auth spec lays out."""

from __future__ import annotations

import json
import logging
import re
from typing import Any
from urllib.parse import urlsplit

import requests

from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.services.oauth_server import OAuthServer
from apps.connectors.services.pinned_http import PinnedHttp

__all__ = ['OAuthDiscovery']

logger = logging.getLogger(__name__)

PROBE = {
    'jsonrpc': '2.0', 'id': 1, 'method': 'initialize',
    'params': {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 'Blacksmith Studio', 'version': '1'}},
}
_PARAM = re.compile(r'(\w+)="([^"]*)"')


class OAuthDiscovery:
    """Asked without a token, the server answers 401 and names its resource's metadata, which names the authorization
    server, whose metadata gives where to sign in, get tokens and register a client. Where a step is missing, the
    spec's fallbacks are tried: the well-known addresses at the server's origin."""

    def find(self, url: str, *, name: str) -> OAuthServer:
        challenge = self._challenge(url, name)
        resource = self._resource_metadata(url, challenge.get('resource_metadata', ''))
        issuer = (resource.get('authorization_servers') or [self._origin(url)])[0]
        server = self._server_metadata(issuer)
        if not server or not all(server.get(key) for key in ('authorization_endpoint', 'token_endpoint', 'registration_endpoint')):
            raise ConnectorRefused(f"{name} does not let new apps register for its sign-in, so it cannot be connected yet.")
        if 'S256' not in (server.get('code_challenge_methods_supported') or ['S256']):
            raise ConnectorRefused(f"{name}'s sign-in does not support the safe way of signing in, so it cannot be connected.")
        return OAuthServer(
            authorize_url=server['authorization_endpoint'],
            token_url=server['token_endpoint'],
            registration_url=server['registration_endpoint'],
            scope=self._scope(challenge.get('scope', ''), resource, server),
            resource=str(resource.get('resource') or url),
            auth_methods=tuple(server.get('token_endpoint_auth_methods_supported') or ('client_secret_basic',)),
        )

    def _challenge(self, url: str, name: str) -> dict[str, str]:
        try:
            response = PinnedHttp.request(
                'POST', url, data=json.dumps(PROBE),
                headers={'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream'}, timeout=(10.0, 20.0),
            )
        except requests.RequestException as exc:
            raise ConnectorRefused("The connector's server could not be reached.") from exc
        if response.status_code != 401:
            raise ConnectorRefused(f'{name} did not ask to sign in. Add it without a sign-in, or with a key.')
        return dict(_PARAM.findall(response.headers.get('www-authenticate', '')))

    def _resource_metadata(self, url: str, named: str) -> dict[str, Any]:
        origin, path = self._origin(url), urlsplit(url).path.rstrip('/')
        for candidate in (named, f'{origin}/.well-known/oauth-protected-resource{path}', f'{origin}/.well-known/oauth-protected-resource'):
            found = self._json(candidate) if candidate else None
            if found:
                return found
        return {}

    def _server_metadata(self, issuer: str) -> dict[str, Any] | None:
        origin, path = self._origin(issuer), urlsplit(issuer).path.rstrip('/')
        for candidate in (
            f'{origin}/.well-known/oauth-authorization-server{path}',
            f'{origin}/.well-known/openid-configuration{path}',
            f"{issuer.rstrip('/')}/.well-known/openid-configuration",
        ):
            found = self._json(candidate)
            if found:
                return found
        return None

    @staticmethod
    def _scope(challenged: str, resource: dict[str, Any], server: dict[str, Any]) -> str:
        """What the server asked for, else what the resource supports. With `offline_access`, where the service has
        it, so a member stays signed in past the first token."""
        scopes = (challenged or ' '.join(resource.get('scopes_supported') or [])).split()
        if scopes and 'offline_access' in (server.get('scopes_supported') or []) and 'offline_access' not in scopes:
            scopes.append('offline_access')
        return ' '.join(scopes)

    @staticmethod
    def _json(url: str) -> dict[str, Any] | None:
        try:
            response = PinnedHttp.request('GET', url, headers={'Accept': 'application/json'}, timeout=(10.0, 20.0))
            found = response.json() if response.status_code == 200 else None
        except (requests.RequestException, ValueError, ConnectorRefused):
            logger.info('connectors: no sign-in metadata at %s', url)
            return None
        return found if isinstance(found, dict) else None

    @staticmethod
    def _origin(url: str) -> str:
        parts = urlsplit(url)
        return f'{parts.scheme}://{parts.netloc}'
