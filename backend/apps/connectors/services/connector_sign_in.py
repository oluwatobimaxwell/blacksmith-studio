"""`ConnectorSignIn` — members signing in to a connector's service, and the tokens their chats' agents call it with."""

from __future__ import annotations

import base64
import hashlib
import secrets
from datetime import timedelta
from typing import Any
from urllib.parse import urlencode

from django.core.cache import cache
from django.db import transaction
from django.utils import timezone

from utils.instance import InstanceValues
from utils.secret_box import SecretBox

from apps.connectors.enums import ConnectorAuth
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector, ConnectorAccount
from apps.connectors.services.oauth_client import OAuthClient
from apps.connectors.services.oauth_discovery import OAuthDiscovery

__all__ = ['ConnectorSignIn']

#: How long a sign-in may take between leaving for the service and coming back.
PENDING_SECONDS = 15 * 60
#: A token this close to running out is refreshed before it is used.
EARLY = timedelta(seconds=60)
EXPIRED = 'Your sign-in has run out or was taken back. Sign in again.'


class ConnectorSignIn:
    """A sign-in leaves for the service with a `state` that names what it was for, kept here a while, and the PKCE
    verifier only we hold; it comes back through the team app, which hands over the code and the state. Only the
    member who left may finish it. Adding a connector that signs in is finished by its admin's own sign-in, which
    lists its tools, so nothing is kept until it works."""

    @staticmethod
    def redirect_uri() -> str:
        return f"{InstanceValues.address('TEAM_APP_URL')}/connectors/callback"

    def start_add(self, *, organization: Any, actor: Any, name: str, url: str, catalogue_key: str = '',
                  reads_only: tuple[str, ...] = (), return_to: str = '/') -> str:
        """Where the admin signs in to add a connector: its service's sign-in page, our app registered there first."""
        from apps.connectors.services.connector_address import ConnectorAddress

        ConnectorAddress.check(url)
        server = OAuthDiscovery().find(url, name=name)
        client = OAuthClient.register(server, redirect_uri=self.redirect_uri(), name=name)
        oauth = {
            'authorize_url': server.authorize_url, 'token_url': server.token_url, 'client_id': client['client_id'],
            'scope': server.scope, 'resource': server.resource, 'token_auth': client['token_auth'],
        }
        return self._leave(oauth, {
            'kind': 'add', 'user': str(actor.pk), 'organization': str(organization.pk), 'name': name, 'url': url,
            'catalogue_key': catalogue_key, 'reads_only': list(reads_only), 'oauth': oauth,
            'sealed_client_secret': SecretBox.default().seal(client['client_secret']) if client['client_secret'] else '',
            'return_to': self._path(return_to),
        })

    def start_add_from_catalogue(self, *, organization: Any, actor: Any, key: str, return_to: str = '/') -> str:
        from apps.connectors.catalogue import ConnectorCatalogue

        entry = ConnectorCatalogue.get(key)
        if entry.auth != ConnectorAuth.OAUTH:
            raise ConnectorRefused(f'{entry.name} is added with a key, not by signing in.')
        return self.start_add(
            organization=organization, actor=actor, name=entry.name, url=entry.url, catalogue_key=entry.key,
            reads_only=entry.reads_only, return_to=return_to,
        )

    def start_connect(self, connector: Connector, user: Any, *, return_to: str = '/') -> str:
        """Where a member signs in to the service with their own account."""
        if connector.auth != ConnectorAuth.OAUTH:
            raise ConnectorRefused(f'{connector.name} needs no sign-in of your own.')
        return self._leave(connector.oauth, {
            'kind': 'connect', 'user': str(user.pk), 'connector': str(connector.pk), 'return_to': self._path(return_to),
        })

    @transaction.atomic
    def finish(self, user: Any, *, state: str, code: str) -> tuple[Connector, str]:
        """The connector signed in to, and the page in the team app to go back to."""
        pending = cache.get(self._key(state))
        if not pending or pending['user'] != str(user.pk):
            raise ConnectorRefused('This sign-in has run out or was started by somebody else. Start it again.')
        cache.delete(self._key(state))
        if pending['kind'] == 'add':
            connector = Connector(
                organization_id=pending['organization'], name=pending['name'], url=pending['url'],
                catalogue_key=pending['catalogue_key'], oauth=pending['oauth'], sealed_client_secret=pending['sealed_client_secret'],
            )
        else:
            connector = Connector.objects.get(pk=pending['connector'])
        tokens = self._client(connector).exchange(code=code, verifier=pending['verifier'], redirect_uri=self.redirect_uri(), name=connector.name)
        if pending['kind'] == 'add':
            from apps.connectors.services.connector_service import ConnectorService

            connector = ConnectorService().add_signed_in(connector, actor=user, reads_only=tuple(pending['reads_only']), token=tokens['access_token'])
        self._keep(connector, user, tokens)
        return connector, pending['return_to']

    def token_for(self, connector: Connector, user: Any, *, refresh: bool = False) -> str:
        """The member's access token, refreshed first when it is about to run out, or '' when they have not signed in
        or their sign-in no longer works."""
        account = ConnectorAccount.objects.filter(connector=connector, user=user).first() if user is not None else None
        if account is None:
            return ''
        box = SecretBox.default()
        if not refresh and (account.expires_at is None or account.expires_at > timezone.now() + EARLY):
            return box.open(account.sealed_access_token)
        if not account.sealed_refresh_token:
            account.delete()
            return ''
        try:
            tokens = self._client(connector).refreshed(box.open(account.sealed_refresh_token), name=connector.name)
        except ConnectorRefused:
            account.delete()
            return ''
        self._keep(connector, user, tokens, refresh_token=box.open(account.sealed_refresh_token))
        return tokens['access_token']

    def forget(self, connector: Connector, user: Any) -> None:
        ConnectorAccount.objects.filter(connector=connector, user=user).delete()

    @staticmethod
    def is_connected(connector: Connector, user: Any) -> bool:
        """Whether the member has signed in to it: as `marked` found, else asked."""
        known = getattr(connector, 'is_connected', None)
        if known is not None:
            return known
        return user is not None and user.is_authenticated and ConnectorAccount.objects.filter(connector=connector, user=user).exists()

    @staticmethod
    def marked(user: Any, connectors: list[Connector]) -> list[Connector]:
        """The connectors, each with `is_connected`: whether the member has signed in to it."""
        signed_in = set(ConnectorAccount.objects.filter(user=user, connector__in=connectors).values_list('connector_id', flat=True))
        for connector in connectors:
            connector.is_connected = connector.pk in signed_in
        return connectors

    def _leave(self, oauth: dict[str, Any], pending: dict[str, Any]) -> str:
        state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(48)
        cache.set(self._key(state), {**pending, 'verifier': verifier}, PENDING_SECONDS)
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b'=').decode()
        query = {
            'response_type': 'code', 'client_id': oauth['client_id'], 'redirect_uri': self.redirect_uri(), 'state': state,
            'code_challenge': challenge, 'code_challenge_method': 'S256',
            **({'scope': oauth['scope']} if oauth.get('scope') else {}),
            **({'resource': oauth['resource']} if oauth.get('resource') else {}),
        }
        separator = '&' if '?' in oauth['authorize_url'] else '?'
        return f"{oauth['authorize_url']}{separator}{urlencode(query)}"

    @staticmethod
    def _keep(connector: Connector, user: Any, tokens: dict[str, Any], *, refresh_token: str = '') -> None:
        """The tokens sealed onto the member's account. A refresh that brings no new refresh token keeps the old."""
        box = SecretBox.default()
        refresh_token = str(tokens.get('refresh_token') or refresh_token)
        ConnectorAccount.objects.update_or_create(connector=connector, user=user, defaults={
            'sealed_access_token': box.seal(str(tokens['access_token'])),
            'sealed_refresh_token': box.seal(refresh_token) if refresh_token else '',
            'expires_at': ConnectorSignIn._expiry(tokens.get('expires_in')),
        })

    @staticmethod
    def _expiry(lasts: Any):
        try:
            return timezone.now() + timedelta(seconds=int(lasts))
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _client(connector: Connector) -> OAuthClient:
        oauth = connector.oauth
        secret = SecretBox.default().open(connector.sealed_client_secret) if connector.sealed_client_secret else ''
        return OAuthClient(
            token_url=oauth['token_url'], client_id=oauth['client_id'], client_secret=secret,
            token_auth=oauth.get('token_auth', 'none'), resource=oauth.get('resource', ''),
        )

    @staticmethod
    def _path(return_to: str) -> str:
        """Only a page of the team app's own: a path, never another site."""
        return return_to if return_to.startswith('/') and not return_to.startswith('//') else '/'

    @staticmethod
    def _key(state: str) -> str:
        return f'connector-sign-in:{state}'
