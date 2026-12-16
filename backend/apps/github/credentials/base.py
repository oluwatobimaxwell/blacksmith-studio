"""`RepoCredentialProvider` — the abstract base every concrete source
subclasses.

Each provider answers four questions:

  1. `can_serve` — do I have raw material to try? (No API calls.)
  2. `mint` — produce a fresh credential. May call GitHub.
  3. `preflight` — verify the credential can reach the project's repo.
  4. `check_health` — read-only status for the health endpoint.

Plus one hook:

  * `on_preflight_failure` — self-heal when preflight fails. Default
    no-op; subclasses implement per source (clear stale OAuth, try
    to rediscover a moved App install, etc.).

The base handles the common preflight shape (`GET /repos/<owner>/<name>`
with the supplied token) so subclasses only override when they need
a different check. The registry is the sole caller — providers know
nothing about each other or about the resolution chain.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING, ClassVar

from clients.github import (
    GithubAuthError,
    GithubClient,
    GithubClientError,
    GithubForbiddenError,
    GithubNotFoundError,
)

from apps.github.credentials.types import (
    CredentialSource,
    HealthStatus,
    PreflightResult,
    RepoCredential,
)

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser


__all__ = ['RepoCredentialProvider']


class RepoCredentialProvider(ABC):
    """One source of GitHub credentials. Stateless — cheap to
    construct on every request, safe to use across threads. The
    registry constructs a fresh provider per resolution to avoid
    accidental cross-request state."""

    #: Which credential mechanism this provider uses. Set by every
    #: concrete subclass.
    source: ClassVar[CredentialSource]

    # ── the four required abstract methods ────────────────────────

    @abstractmethod
    def can_serve(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> bool:
        """Cheap raw-material check. No GitHub calls, no expensive
        DB joins — just 'is the data present for me to try?'.
        The registry uses this to skip providers that obviously
        can't help before spending a mint round-trip."""

    @abstractmethod
    def mint(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> RepoCredential:
        """Produce a fresh credential. May call GitHub (App JWT →
        install-token exchange). Must raise `CredentialUnavailable`
        with a specific message on structural failure — the registry
        catches it and moves to the next provider."""

    @abstractmethod
    def check_health(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> HealthStatus:
        """Read-only status for the health endpoint. Never triggers
        side effects — no self-heal, no token clearing. Just
        answers 'if the registry asked me to serve right now, what
        state am I in?'."""

    # ── the two hooks with a shared default ───────────────────────

    def preflight(
        self, *, project: 'Project', credential: RepoCredential,
    ) -> PreflightResult:
        """Verify the credential reaches the project's repo. Default:
        `GET /repos/<owner>/<name>` with the token. Cheap — one
        request. Subclasses override when a different check makes
        sense (e.g. a provider that always uses a JWT flow instead
        of a repo read)."""
        repo = getattr(project, 'repo_full_name', '') or ''
        if not repo or '/' not in repo:
            return PreflightResult.failed(
                status_code=0,
                message='Project has no linked GitHub repo.',
            )
        client = GithubClient(credential.token)
        try:
            client.get_repo(repo)
            return PreflightResult.success()
        except GithubAuthError as exc:
            return PreflightResult.failed(
                status_code=exc.status_code or 401,
                message=exc.message or 'Token was rejected by GitHub.',
            )
        except GithubForbiddenError as exc:
            return PreflightResult.failed(
                status_code=exc.status_code or 403,
                message=exc.message or 'GitHub refused with 403.',
            )
        except GithubNotFoundError as exc:
            return PreflightResult.failed(
                status_code=exc.status_code or 404,
                message=(
                    exc.message
                    or f'Credential cannot reach {repo!r}.'
                ),
            )
        except GithubClientError as exc:
            return PreflightResult.failed(
                status_code=exc.status_code or 502,
                message=exc.message or 'GitHub upstream failure.',
            )

    def on_preflight_failure(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None',
        credential: RepoCredential,
        result: PreflightResult,
    ) -> None:
        """Self-heal hook. Called by the registry after a preflight
        failure, before it moves to the next provider. Default: no-op.
        Concrete subclasses do source-specific cleanup here — clear
        a stale OAuth token, ask GitHub whether a moved App install
        can take over the project. Idempotent by design; failures
        inside the hook are logged and swallowed by the registry."""
        return None
