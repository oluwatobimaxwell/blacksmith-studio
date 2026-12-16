"""`GitGrants` — making, finding and ending a sandbox's git grant."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from django.conf import settings

from apps.sandboxes.models import GitGrant
from apps.sandboxes.services.grant_store import GrantStore

if TYPE_CHECKING:
    from apps.sandboxes.models import Sandbox

__all__ = ['GitGrants', 'OpenGrant']


@dataclass(frozen=True)
class OpenGrant:
    grant: GitGrant
    #: The remote the container uses. Carries the token, so it is only
    #: ever handed to the container it was made for.
    url: str
    #: Under which the agent's app tools each have an address: the CI
    #: report, linking the pull request, the QA checklist, the review. The
    #: same token, so the same scope and life.
    agent_tools_url: str = ''


class GitGrants(GrantStore):
    def open(self, *, sandbox: 'Sandbox', branch: str, actor: Any = None) -> OpenGrant:
        token, token_hash = self.mint()
        grant = GitGrant.objects.create(
            sandbox=sandbox,
            project=sandbox.project,
            actor=actor,
            branch=branch,
            token_hash=token_hash,
            expires_at=self.expiry(),
        )
        return OpenGrant(
            grant=grant,
            url=self.url_for(token, sandbox.project.repo_full_name),
            agent_tools_url=self.agent_tools_url_for(token),
        )

    def find(self, token: str) -> GitGrant | None:
        """The live grant this token opens, or None."""
        grant = (
            GitGrant.objects.select_related('project', 'actor', 'sandbox')
            .filter(token_hash=self.hash(token))
            .first()
        )
        return grant if grant is not None and grant.is_live else None

    @staticmethod
    def agent_tools_url_for(token: str) -> str:
        return f"{settings.GIT_GATE_URL.rstrip('/')}/{token}/agent"

    @staticmethod
    def url_for(token: str, repo_full_name: str) -> str:
        """`<gate>/<token>/<owner>/<repo>.git`. The repository is in the
        path so git prints something readable; the gate takes it from
        the grant, never from here."""
        base = settings.GIT_GATE_URL.rstrip('/')
        return f'{base}/{token}/{repo_full_name}.git'
