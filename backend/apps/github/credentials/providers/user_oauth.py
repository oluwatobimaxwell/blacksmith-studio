"""`UserOAuthProvider` — mints credentials from the caller's own
GitHub connection.

`can_serve` requires an actor with a live `GithubConnection` (non-
empty token). `mint` renews the stored token first when it is spent —
we authenticate as a GitHub App, so user tokens last eight hours and
carry a refresh token. `on_preflight_failure` handles the 401 case
(token rejected): try one renewal, and only clear the grant when even
that fails, so an ordinary expiry stops reading as a revoked account.
404 is left alone — GitHub returns 404 for private repos the caller
can't access, and the token stays valid for every other repo, so
wiping it would nuke PR opens on unrelated projects.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, ClassVar

from apps.github.credentials.base import RepoCredentialProvider
from apps.github.credentials.errors import CredentialUnavailable
from apps.github.credentials.types import (
    CredentialSource,
    HealthStatus,
    PreflightResult,
    RepoCredential,
)

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser


__all__ = ['UserOAuthProvider']

logger = logging.getLogger(__name__)

#: Where the FE renders the "connect / reconnect GitHub" flow.
#: Surfaced by `check_health` so callers can render a specific CTA
#: without knowing the URL scheme themselves.
_RECONNECT_URL = '/settings/github'


class UserOAuthProvider(RepoCredentialProvider):
    """Actor-scoped OAuth. The caller's own GitHub identity — their
    permissions on GitHub become their permissions in the app."""

    source: ClassVar[CredentialSource] = CredentialSource.OAUTH

    def can_serve(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> bool:
        if actor is None:
            return False
        return self._connection_for(actor) is not None

    def mint(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> RepoCredential:
        connection = None if actor is None else self._connection_for(actor)
        if connection is None:
            raise CredentialUnavailable(
                'No live GitHub connection for this user.',
            )
        from apps.github.services.connection_tokens import (  # lazy: circular safety
            GithubConnectionTokenService,
        )

        token = GithubConnectionTokenService().fresh_token(connection)
        return RepoCredential(
            token=token,
            source=self.source,
            identity=f'user:{actor.pk}',
            # Real now that these are App user tokens. `None` still
            # means non-expiring, which is what an App with token
            # expiry switched off hands out.
            expires_at=connection.expires_at,
        )

    def on_preflight_failure(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None',
        credential: RepoCredential,
        result: PreflightResult,
    ) -> None:
        """Renew on 401, and only clear the grant if renewal fails.

        401 proves the token GitHub just saw is dead. It does not prove
        the *grant* is — an App user token dies of old age every eight
        hours, and blanking the row for that reason is what made an
        expiry indistinguishable from a revoked account. So: try the
        refresh token once; clear only when there is nothing left to
        renew with.

        GitHub returns 404 for private repos the caller can't reach
        (private-repo enumeration protection), which does NOT mean the
        token is dead — the same token still works for every other repo
        the user has access to, so clearing on 404 would break
        unrelated PR opens. 403 (rate limit / scope) and 5xx (upstream
        blip) are left alone for the same reason."""
        if actor is None or result.error is None:
            return
        if result.error.status_code != 401:
            return
        from apps.github.services.connection_tokens import (
            GithubConnectionTokenService,  # lazy: circular safety
        )

        connection = self._connection_for(actor)
        if connection is None:
            return
        if GithubConnectionTokenService().renew_or_forget(connection):
            logger.info('user_oauth: renewed token for user=%s after a 401 on project=%s', actor.pk, project.pk)
        else:
            logger.warning('user_oauth: cleared stale token for user=%s after GitHub 401 on project=%s', actor.pk, project.pk)

    def check_health(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> HealthStatus:
        if actor is None:
            return HealthStatus.not_applicable(
                'Health check ran without an actor in scope.',
            )
        connection = self._connection_for(actor)
        if connection is None:
            return HealthStatus.missing(
                'Connect your GitHub account to work with this repo.',
                who_can_fix='self',
                action_url=_RECONNECT_URL,
                action_label='Connect GitHub',
            )
        return HealthStatus.healthy()

    # ── helpers ────────────────────────────────────────────────────

    @staticmethod
    def _connection_for(actor: 'CustomUser'):
        """The actor's `GithubConnection`, if the token isn't empty.
        Empty-token rows are treated as "no connection" — that's the
        state `on_preflight_failure` transitions the row into once
        GitHub rejects the token."""
        from apps.github.models import GithubConnection  # lazy import
        return (
            GithubConnection.objects
            .filter(user=actor)
            .exclude(access_token='')
            .first()
        )
