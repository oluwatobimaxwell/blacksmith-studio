from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any
from urllib.parse import urlencode

import requests
from django.core.signing import BadSignature, SignatureExpired

from clients.github import GithubClient, GithubClientError
from utils.instance import InstanceValues
from utils.signed_state import SignedState

from apps.github.services.sign_in_callback import GithubSignInCallback

__all__ = [
    'AccessTokenResult',
    'GithubNotConfiguredError',
    'GithubOAuthError',
    'GithubOAuthService',
    'GithubUser',
]


class GithubOAuthError(Exception):
    """Raised for any failure during the OAuth exchange or REST proxy call. Its message can be GitHub's own, so it is
    for the log: the person is told `DETAIL`."""

    DETAIL = 'GitHub did not accept the request. Try again, or connect GitHub again.'


class GithubNotConfiguredError(GithubOAuthError):
    """OAuth client credentials are not configured on the server."""

    DETAIL = 'GitHub is not set up on this Studio yet. Contact your Studio administrator.'


@dataclass
class AccessTokenResult:
    """What GitHub hands back from a token exchange or a renewal.

    `refresh_token` and the two lifetimes are empty/None when the App
    has token expiry switched off — GitHub then issues a token that
    never dies and nothing to renew it with."""

    access_token: str
    scope: str
    token_type: str
    refresh_token: str = ''
    #: Seconds until `access_token` expires; None when it doesn't.
    expires_in: int | None = None
    #: Seconds until `refresh_token` expires; None when it doesn't.
    refresh_token_expires_in: int | None = None


@dataclass
class GithubUser:
    id: int
    login: str
    avatar_url: str


class GithubOAuthService:
    STATE_SALT = 'apps.github.oauth_state'
    STATE_MAX_AGE_SECONDS = 5 * 60
    AUTHORIZE_URL = 'https://github.com/login/oauth/authorize'
    TOKEN_URL = 'https://github.com/login/oauth/access_token'
    # GitHub App user-to-server tokens (`ghu_*`) ignore the `?scope=`
    # parameter — permissions come from the App's configured
    # permissions on github.com + per-install consent. We keep this
    # string for forward-compat if we ever migrate to a classic OAuth
    # App, but at runtime it has no effect for the current flow.
    SCOPES = 'read:user repo'
    REQUEST_TIMEOUT = 10

    @classmethod
    def _credentials(cls) -> tuple[str, str, str]:
        client_id = InstanceValues.get('GITHUB_CLIENT_ID')
        client_secret = InstanceValues.get('GITHUB_CLIENT_SECRET')
        redirect_uri = GithubSignInCallback.url()
        if not (client_id and client_secret and redirect_uri):
            raise GithubNotConfiguredError(
                'GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and GITHUB_REDIRECT_URI must be set.'
            )
        return client_id, client_secret, redirect_uri

    @classmethod
    def _resolve_redirect_uri(cls, requested: str | None) -> str:
        """Pick the redirect_uri to use for this OAuth round-trip.

        Callers can pass an override (e.g. the FE app that initiated
        the popup). The value must appear on the
        `GITHUB_REDIRECT_URIS` allow-list. When `requested` is empty
        we fall back to the default `GITHUB_REDIRECT_URI`."""
        if not requested:
            return GithubSignInCallback.url()
        if requested not in GithubSignInCallback.allowed():
            raise GithubOAuthError(
                f'Redirect URI {requested!r} is not in the allow-list.'
            )
        return requested

    @classmethod
    def issue_state(cls) -> str:
        return SignedState(cls.STATE_SALT, cls.STATE_MAX_AGE_SECONDS).issue()

    @classmethod
    def verify_state(cls, state: str) -> None:
        if not state:
            raise GithubOAuthError('Missing OAuth state.')
        try:
            SignedState(cls.STATE_SALT, cls.STATE_MAX_AGE_SECONDS).check(state)
        except SignatureExpired as exc:
            raise GithubOAuthError('OAuth state has expired.') from exc
        except BadSignature as exc:
            raise GithubOAuthError('Invalid OAuth state.') from exc

    @classmethod
    def build_authorize_url(
        cls, state: str, redirect_uri: str | None = None,
    ) -> str:
        client_id, _, _ = cls._credentials()
        effective_uri = cls._resolve_redirect_uri(redirect_uri)
        params = {
            'client_id': client_id,
            'redirect_uri': effective_uri,
            'scope': cls.SCOPES,
            'state': state,
            'allow_signup': 'false',
        }
        return f'{cls.AUTHORIZE_URL}?{urlencode(params)}'

    @classmethod
    def exchange_code(
        cls, code: str, redirect_uri: str | None = None,
    ) -> AccessTokenResult:
        # Token exchange isn't a REST API call — it lives at the OAuth
        # web endpoint, which githubkit doesn't cover. Keep `requests`
        # here only.
        client_id, client_secret, _ = cls._credentials()
        effective_uri = cls._resolve_redirect_uri(redirect_uri)
        response = requests.post(
            cls.TOKEN_URL,
            data={
                'client_id': client_id,
                'client_secret': client_secret,
                'code': code,
                'redirect_uri': effective_uri,
            },
            headers={'Accept': 'application/json'},
            timeout=cls.REQUEST_TIMEOUT,
        )
        if not response.ok:
            raise GithubOAuthError(
                f'GitHub token exchange failed ({response.status_code}).'
            )
        payload: dict[str, Any] = response.json()
        if 'error' in payload:
            raise GithubOAuthError(cls._exchange_error(payload))
        return cls._token_result(payload)

    @staticmethod
    def _exchange_error(payload: dict[str, Any]) -> str:
        """GitHub's refusal, in words the person reading it can act on.

        `bad_verification_code` is the one they meet: a code is
        single-use and lives ten minutes, so it means the handshake was
        already spent or sat too long. GitHub's own sentence for it —
        "The code passed is incorrect or expired" — describes a
        parameter nobody outside this file has seen.
        """
        if payload.get('error') == 'bad_verification_code':
            return (
                'That GitHub sign-in had already been used. Connect '
                'again and it will go through.'
            )
        return payload.get('error_description') or payload['error']

    @classmethod
    def refresh(cls, refresh_token: str) -> AccessTokenResult:
        """Trade a refresh token for a fresh access token.

        GitHub rotates the refresh token on every call, so the result
        must be stored whole — reusing the old one after a successful
        refresh fails. A refresh token that has expired or already been
        spent comes back as an `error` payload, which surfaces here as
        `GithubOAuthError` for the caller to turn into a reconnect
        prompt."""
        client_id, client_secret, _ = cls._credentials()
        response = requests.post(
            cls.TOKEN_URL,
            data={
                'client_id': client_id,
                'client_secret': client_secret,
                'grant_type': 'refresh_token',
                'refresh_token': refresh_token,
            },
            headers={'Accept': 'application/json'},
            timeout=cls.REQUEST_TIMEOUT,
        )
        if not response.ok:
            raise GithubOAuthError(
                f'GitHub token refresh failed ({response.status_code}).'
            )
        payload: dict[str, Any] = response.json()
        if 'error' in payload:
            raise GithubOAuthError(
                payload.get('error_description') or payload['error']
            )
        return cls._token_result(payload)

    @staticmethod
    def _token_result(payload: dict[str, Any]) -> AccessTokenResult:
        """Read a token payload. Shared by the initial exchange and by
        renewal — GitHub answers both with the same shape."""
        def _seconds(key: str) -> int | None:
            raw = payload.get(key)
            try:
                return int(raw) if raw is not None else None
            except (TypeError, ValueError):
                return None

        return AccessTokenResult(
            access_token=payload['access_token'],
            scope=payload.get('scope', ''),
            token_type=payload.get('token_type', 'bearer'),
            refresh_token=payload.get('refresh_token', '') or '',
            expires_in=_seconds('expires_in'),
            refresh_token_expires_in=_seconds('refresh_token_expires_in'),
        )

    @classmethod
    def fetch_user(cls, access_token: str) -> GithubUser:
        try:
            user = GithubClient(access_token).fetch_user()
        except GithubClientError as exc:
            raise GithubOAuthError(exc.message) from exc
        return GithubUser(
            id=user.id, login=user.login, avatar_url=user.avatar_url,
        )

    @classmethod
    def verify_connection(cls, connection):
        """Hit GitHub with the stored token to test the connection.

        Returns a tuple `(is_live, refreshed_connection)`:
          - `(True, connection)`  — token still works; if GitHub-side
            user fields (login/avatar) drifted, the row is updated in
            place and the refreshed instance returned.
          - `(False, None)`       — GitHub rejected the token (401/403).
            The connection row is deleted from the DB so the next
            existence check tells the truth.

        Raises `GithubOAuthError` for unexpected failures (network,
        GitHub 5xx). Callers should treat those as "unknown" rather
        than "definitely disconnected" — don't delete on those.
        """
        from clients.github.errors import (
            GithubAuthError,
            GithubForbiddenError,
        )

        # Renew before asking. An App user token dies of old age every
        # eight hours, and this method's answer to a rejected token is
        # to delete the row — the harshest possible reading of what is
        # usually just an expiry.
        from apps.github.services.connection_tokens import GithubConnectionTokenService

        token = GithubConnectionTokenService().fresh_token(connection)
        try:
            user = GithubClient(token).fetch_user()
        except (GithubAuthError, GithubForbiddenError):
            connection.delete()
            return (False, None)
        except GithubClientError as exc:
            raise GithubOAuthError(exc.message) from exc

        # Quietly refresh drift (renamed login, new avatar) so cached
        # display strings don't go stale.
        dirty: list[str] = []
        if connection.github_user_id != user.id:
            connection.github_user_id = user.id
            dirty.append('github_user_id')
        if connection.github_username != user.login:
            connection.github_username = user.login
            dirty.append('github_username')
        avatar = user.avatar_url or ''
        if connection.github_avatar_url != avatar:
            connection.github_avatar_url = avatar
            dirty.append('github_avatar_url')
        if dirty:
            connection.save(update_fields=dirty)
        return (True, connection)

    @classmethod
    def fetch_repos(
        cls,
        access_token: str,
        *,
        query: str = '',
        org: str | None = None,
    ) -> list[dict[str, Any]]:
        from clients.github.errors import (
            GithubAuthError,
            GithubForbiddenError,
        )
        try:
            repos = GithubClient(access_token).fetch_repos(query=query, org=org)
        except (GithubAuthError, GithubForbiddenError):
            raise
        except GithubClientError as exc:
            raise GithubOAuthError(exc.message) from exc
        return [asdict(r) for r in repos]

    @classmethod
    def create_repo(
        cls,
        access_token: str,
        *,
        name: str,
        private: bool = True,
        description: str = '',
        org: str | None = None,
    ) -> dict[str, Any]:
        """Create a repo on the caller's account, or in `org`, and return it in the
        same shape `fetch_repos` yields, so the picker can show it
        without a refetch.

        `GithubForbiddenError` here usually means the App lacks
        `Administration: write` on the account, or the user hasn't
        consented to it yet. The view turns that into an answer the
        reader can act on rather than a bare 403.
        """
        from clients.github.errors import (
            GithubAuthError,
            GithubForbiddenError,
            GithubRepoNameTakenError,
        )
        try:
            repo = GithubClient(access_token).create_repo(
                name, private=private, description=description, org=org,
            )
        except (
            GithubAuthError, GithubForbiddenError, GithubRepoNameTakenError,
        ):
            # The name clash goes through untranslated for the same
            # reason the other two do: the caller has a better answer
            # for it than "GitHub said no".
            raise
        except GithubClientError as exc:
            raise GithubOAuthError(exc.message) from exc
        return asdict(repo)

    @classmethod
    def fetch_orgs(cls, access_token: str) -> list[dict[str, Any]]:
        from clients.github.errors import (
            GithubAuthError,
            GithubForbiddenError,
        )
        try:
            orgs = GithubClient(access_token).fetch_orgs()
        except (GithubAuthError, GithubForbiddenError):
            raise
        except GithubClientError as exc:
            raise GithubOAuthError(exc.message) from exc
        return [asdict(o) for o in orgs]
