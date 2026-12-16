"""`GateCredential` — the GitHub credential the gate uses for a grant."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from django.core.cache import cache

from apps.sandboxes.models import GitGrant

__all__ = ['GateCredential']

logger = logging.getLogger(__name__)

#: Refreshed this long before GitHub says it expires, so a push that
#: starts near the end of its life does not fail halfway.
MARGIN_SECONDS = 5 * 60


class GateCredential:
    """A token for the grant's repository that the sandbox never sees.

    The App installation's, narrowed to this one repository and to
    writing its contents: a token that leaked from here could still do
    no more than push to this repository. A project the App is not
    installed on falls back to the owner's own credential, which is how
    those projects are written to today; it stays in the gate either
    way.
    """

    def token_for(self, grant: GitGrant) -> str:
        project = grant.project
        if project.github_installation_id:
            return self._scoped(grant)
        from apps.github.credentials import CredentialPurpose, CredentialRegistry

        logger.info('git gate: project %s has no App installation; using the owner credential', project.pk)
        return CredentialRegistry().resolve(
            project=project, actor=grant.actor, purpose=CredentialPurpose.USER_ACTION,
        ).token

    def _scoped(self, grant: GitGrant) -> str:
        key = f'git-gate:token:{grant.pk}'
        cached = cache.get(key)
        if cached:
            return cached
        from clients.github.client import GithubClient

        project = grant.project
        minted = GithubClient.mint_scoped_installation_token(
            project.github_installation_id,
            repositories=[project.repo_full_name.split('/', 1)[-1]],
            permissions={'contents': 'write'},
        )
        cache.set(key, minted.token, timeout=self._lifetime(minted.expires_at))
        return minted.token

    @staticmethod
    def _lifetime(expires_at: str) -> int:
        try:
            ends = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
        except ValueError:
            return 30 * 60
        left = (ends - datetime.now(timezone.utc)).total_seconds() - MARGIN_SECONDS
        return max(60, int(left))
