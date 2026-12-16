"""Keeping a `GithubConnection`'s access token alive.

We authenticate as a GitHub App, so user tokens (`ghu_*`) expire after
eight hours and arrive with a six-month refresh token. Before this,
neither the refresh token nor the expiry was stored, so every
apprentice was thrown back to the reconnect screen roughly twice a
working day — and the credential layer's 401 self-heal blanked the
grant, making an ordinary expiry look identical to a revoked one.

`GithubConnectionTokenService` owns both halves of the answer: writing
a token payload down whole, and trading a stale one in for a fresh
token before a caller ever sees it.

It also owns the lookup that gets there. "The live token for this
user" was being re-derived by every caller that needed one — the same
`filter(user=…).exclude(access_token='')` written out seven times,
each free to forget the `exclude` and hand a blank string to GitHub.
"""

from __future__ import annotations

import logging

from django.db import transaction
from django.utils import timezone

from apps.github.services.oauth import AccessTokenResult, GithubOAuthError, GithubOAuthService

__all__ = ['GithubConnectionTokenService', 'TokenRefreshFailed']

logger = logging.getLogger('apps.github.connection_tokens')


class TokenRefreshFailed(Exception):
    """Renewal is not possible: no refresh token, it has expired, or
    GitHub rejected it. The caller's move is a reconnect prompt."""


class GithubConnectionTokenService:
    """Reads and renews the stored user-to-server token."""

    #: The columns a token payload is written to, and a renewal brings up to date.
    TOKEN_FIELDS = ('access_token', 'refresh_token', 'expires_at', 'refresh_token_expires_at', 'scope')

    def for_user(self, user) -> str:
        """A live access token for `user`, or `''` if there is none.

        The one place that knows what "this user's GitHub token" means.
        Callers decide what an empty answer is worth to them: a setup
        step turns it into "connect your account", a background job
        into a reason on a row.
        """
        from apps.github.models import GithubConnection

        connection = (
            GithubConnection.objects
            .filter(user=user)
            .exclude(access_token='')
            .first()
        )
        return self.fresh_token(connection) if connection else ''

    def token_fields(self, result: AccessTokenResult) -> dict:
        """A token payload as the columns that hold it.

        Returned as a dict so `update_or_create(defaults=...)` and a
        plain field assignment can share one definition of what a
        token result means."""
        now = timezone.now()
        expires_at = (
            now + timezone.timedelta(seconds=result.expires_in)
            if result.expires_in is not None
            else None
        )
        refresh_expires_at = (
            now + timezone.timedelta(seconds=result.refresh_token_expires_in)
            if result.refresh_token_expires_in is not None
            else None
        )
        return {
            'access_token': result.access_token,
            'refresh_token': result.refresh_token,
            'expires_at': expires_at,
            'refresh_token_expires_at': refresh_expires_at,
            'scope': result.scope,
        }

    def refresh(self, connection) -> str:
        """Renew `connection`'s access token and return the new one.

        GitHub rotates the refresh token on every renewal, so the whole
        result is written back — keeping the old refresh token would
        make the *next* renewal fail. Raises `TokenRefreshFailed` when
        there is nothing to renew with or GitHub says no.

        One renewal at a time per connection. Two at once (a sandbox's
        `gh` and a server call that both found the token expiring) would
        both spend the same refresh token; GitHub honours the first and
        refuses the second, which used to read as a revoked account and
        wipe the grant. So the row is locked first, and a renewal that
        waited behind another takes the token that one got."""
        from apps.github.models import GithubConnection

        stale = connection.access_token
        with transaction.atomic():
            current = GithubConnection.objects.select_for_update().get(pk=connection.pk)
            if current.access_token and current.access_token != stale and not current.is_expiring():
                self._adopt(connection, current)
                return current.access_token
            if not current.can_refresh():
                raise TokenRefreshFailed(
                    'No live refresh token for this connection.',
                )
            try:
                result = GithubOAuthService.refresh(current.refresh_token)
            except GithubOAuthError as exc:
                raise TokenRefreshFailed(str(exc)) from exc
            fields = self.token_fields(result)
            for name, value in fields.items():
                setattr(current, name, value)
            current.save(update_fields=[*fields, 'updated_at'])
        self._adopt(connection, current)
        logger.info(
            'github token refreshed for user=%s (expires_at=%s)',
            connection.user_id, connection.expires_at,
        )
        return connection.access_token

    def renew_or_forget(self, connection) -> str:
        """After GitHub refused `connection`'s token: renewed, or, when it
        cannot be, the grant cleared, so the person is asked to reconnect
        rather than every caller trying the dead token again. The new
        token, or `''` once forgotten."""
        from apps.github.models import GithubConnection

        try:
            return self.refresh(connection)
        except TokenRefreshFailed as exc:
            logger.info('github: renewal declined for user=%s (%s); clearing the grant', connection.user_id, exc)
        GithubConnection.objects.filter(pk=connection.pk).exclude(access_token='').update(access_token='')
        connection.access_token = ''
        return ''

    @staticmethod
    def _adopt(connection, current) -> None:
        """The caller's copy of the row brought up to the renewed one."""
        for name in GithubConnectionTokenService.TOKEN_FIELDS:
            setattr(connection, name, getattr(current, name))

    def fresh_token(self, connection) -> str:
        """The connection's access token, renewed first if it is spent
        or nearly so.

        A renewal that fails is not fatal here: the stored token may
        still have a few seconds of life, and letting the caller try it
        turns a refresh outage into at worst the behaviour we had
        before renewal existed. The 401 path stays the authority on
        whether a grant is really dead."""
        if not connection.is_expiring():
            return connection.access_token
        try:
            return self.refresh(connection)
        except TokenRefreshFailed as exc:
            logger.warning(
                'github token refresh failed for user=%s: %s',
                connection.user_id, exc,
            )
            return connection.access_token
