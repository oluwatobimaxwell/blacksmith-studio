"""`OAuthClient` — our app at a connector's service: registering it, and getting tokens with it."""

from __future__ import annotations

import base64
import json
import logging
from typing import Any

import requests

from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.services.oauth_server import OAuthServer
from apps.connectors.services.pinned_http import PinnedHttp

__all__ = ['OAuthClient']

logger = logging.getLogger(__name__)

APP_NAME = 'Blacksmith Studio'
#: The safest way the service allows, first: a public client proves itself with PKCE alone.
AUTH_METHODS = ('none', 'client_secret_post', 'client_secret_basic')


class OAuthClient:
    def __init__(self, *, token_url: str, client_id: str, client_secret: str = '', token_auth: str = 'none', resource: str = '') -> None:
        self._token_url = token_url
        self._client_id = client_id
        self._client_secret = client_secret
        self._token_auth = token_auth
        self._resource = resource

    @staticmethod
    def register(server: OAuthServer, *, redirect_uri: str, name: str) -> dict[str, str]:
        """Our app registered with the service (RFC 7591): its `client_id`, `client_secret` when it gave one, and
        `token_auth`, how it proves itself."""
        method = next((each for each in AUTH_METHODS if each in server.auth_methods), 'client_secret_basic')
        body = {
            'client_name': APP_NAME, 'redirect_uris': [redirect_uri], 'grant_types': ['authorization_code', 'refresh_token'],
            'response_types': ['code'], 'token_endpoint_auth_method': method,
        }
        answer = OAuthClient._post(server.registration_url, json.dumps(body), {'Content-Type': 'application/json'}, name, (200, 201))
        if not answer.get('client_id'):
            raise ConnectorRefused(f'{name} did not register Blacksmith Studio for its sign-in. Try again.')
        return {
            'client_id': str(answer['client_id']), 'client_secret': str(answer.get('client_secret') or ''),
            'token_auth': str(answer.get('token_endpoint_auth_method') or method),
        }

    def exchange(self, *, code: str, verifier: str, redirect_uri: str, name: str) -> dict[str, Any]:
        """The tokens a finished sign-in is worth."""
        return self._token({'grant_type': 'authorization_code', 'code': code, 'redirect_uri': redirect_uri, 'code_verifier': verifier}, name)

    def refreshed(self, refresh_token: str, *, name: str) -> dict[str, Any]:
        return self._token({'grant_type': 'refresh_token', 'refresh_token': refresh_token}, name)

    def _token(self, form: dict[str, str], name: str) -> dict[str, Any]:
        headers = {'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json'}
        form = {**form, 'client_id': self._client_id, **({'resource': self._resource} if self._resource else {})}
        if self._token_auth == 'client_secret_post':
            form['client_secret'] = self._client_secret
        elif self._token_auth == 'client_secret_basic':
            pair = f'{self._client_id}:{self._client_secret}'.encode()
            headers['Authorization'] = f'Basic {base64.b64encode(pair).decode()}'
        answer = self._post(self._token_url, form, headers, name, (200,))
        if not answer.get('access_token'):
            raise ConnectorRefused(f'{name} turned down the sign-in. Try again.')
        return answer

    @staticmethod
    def _post(url: str, data: Any, headers: dict[str, str], name: str, ok: tuple[int, ...]) -> dict[str, Any]:
        try:
            response = PinnedHttp.request('POST', url, data=data, headers=headers, timeout=(10.0, 30.0))
            answer = response.json() if response.status_code in ok else None
        except (requests.RequestException, ValueError) as exc:
            logger.warning('connectors: %s sign-in did not answer at %s', name, url, exc_info=True)
            raise ConnectorRefused(f'{name} could not be reached to sign in. Try again.') from exc
        if not isinstance(answer, dict):
            logger.warning('connectors: %s sign-in turned us down at %s (%s)', name, url, response.status_code)
            raise ConnectorRefused(f'{name} turned down the sign-in. Try again.')
        return answer
