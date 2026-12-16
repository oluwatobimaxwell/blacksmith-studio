"""`AppInstallProvider` — mints installation tokens from a project's
stored `github_installation_id`.

`mint` goes through `GithubClient.mint_installation_token` (JWT →
installation-token exchange, ~1h TTL). `on_preflight_failure`
handles the "install went stale" case: on a 404, ask GitHub whether
any install now covers the project's repo (`discover_installation`).
If yes, update the stored id and let the retry pick it up on the
next request. If no, mark the install stale so the health endpoint
speaks up.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING, ClassVar

from django.utils import timezone

from clients.github import (
    GithubAuthError,
    GithubClient,
    GithubClientError,
    GithubNotFoundError,
)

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


__all__ = ['AppInstallProvider']

logger = logging.getLogger(__name__)

#: GitHub caps installation tokens at ~1h. We don't parse the
#: response's `expires_at` (mint_installation_token doesn't expose
#: it today), but the value goes on the `RepoCredential` as a hint
#: for anyone reading the log line — real validity is whatever
#: GitHub decides.
_INSTALL_TOKEN_TTL_HINT = timedelta(minutes=55)


class AppInstallProvider(RepoCredentialProvider):
    """Project-scoped App install. Independent of any specific user;
    great for background jobs and for the reviewer's bot identity."""

    source: ClassVar[CredentialSource] = CredentialSource.APP_INSTALL

    def can_serve(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> bool:
        return bool(getattr(project, 'github_installation_id', None))

    def mint(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> RepoCredential:
        installation_id = project.github_installation_id
        if not installation_id:
            raise CredentialUnavailable(
                'Project has no GitHub App installation on file.',
            )
        try:
            token = GithubClient.mint_installation_token(installation_id)
        except (GithubAuthError, GithubNotFoundError) as exc:
            # The App install is gone from GitHub's side (uninstalled,
            # suspended, id no longer valid). Signal to the registry
            # to move on; `on_preflight_failure` will run cleanup.
            raise CredentialUnavailable(
                f'App installation {installation_id} rejected: '
                f'{exc.message}',
            ) from exc
        except GithubClientError as exc:
            raise CredentialUnavailable(
                f'Could not mint App installation token: {exc.message}',
            ) from exc
        return RepoCredential(
            token=token,
            source=self.source,
            identity=f'app_install:{installation_id}',
            expires_at=timezone.now() + _INSTALL_TOKEN_TTL_HINT,
        )

    def on_preflight_failure(
        self,
        *,
        project: 'Project',
        actor: 'CustomUser | None',
        credential: RepoCredential,
        result: PreflightResult,
    ) -> None:
        """A 404 on an App-install token = this install doesn't
        cover this repo anymore. Two common causes: the repo was
        transferred to a different account (or the App was reinstalled
        with a new id), or the App was uninstalled from the repo's
        scope. Try to rediscover once — if a fresh install now covers
        the repo, adopt its id. Otherwise clear the stored id so the
        health endpoint reports 'reinstall required'."""
        if result.error is None or result.error.status_code != 404:
            return
        try:
            from apps.github.services.repo_setup import RepoSetupService
        except Exception:  # pragma: no cover — import safety
            return
        try:
            app_client = GithubClient.as_app()
        except GithubClientError as exc:
            logger.warning(
                'app_install: cannot self-heal — App auth unavailable '
                '(%s)', exc.message,
            )
            return
        service = RepoSetupService(project, app_client)
        new_id = service.discover_installation()
        if new_id and new_id != project.github_installation_id:
            project.github_installation_id = new_id
            project.save(
                update_fields=['github_installation_id', 'updated_at'],
            )
            logger.info(
                'app_install: rediscovered installation %s for '
                'project=%s (was %s)',
                new_id, project.pk, credential.identity,
            )
            return
        # No install now covers the repo — mark stale so the FE prompts
        # a reinstall.
        try:
            from apps.github.services.project_github_status import (
                ProjectGithubStatusService,
            )
        except Exception:  # pragma: no cover
            return
        ProjectGithubStatusService.clear_stale_installation(project)
        logger.warning(
            'app_install: no installation now covers project=%s '
            '(was %s) — cleared for reinstall',
            project.pk, credential.identity,
        )

    def check_health(
        self, *, project: 'Project', actor: 'CustomUser | None',
    ) -> HealthStatus:
        installation_id = getattr(project, 'github_installation_id', None)
        if not installation_id:
            # Local: `apps.github.services` reaches back into this
            # package on the way up.
            from apps.github.services.app_links import app_install_url

            owner = self._repo_owner(project)
            action_url = (app_install_url() or None) if owner else None
            return HealthStatus.missing(
                (
                    "The Blacksmith App isn't installed on "
                    f'`{owner}`. Reinstall to enable pull request reviews.'
                    if owner else
                    "The Blacksmith App isn't installed on this repo's "
                    'account.'
                ),
                who_can_fix='project_owner',
                action_url=action_url,
                action_label='Install App',
            )
        return HealthStatus.healthy()

    # ── helpers ────────────────────────────────────────────────────

    @staticmethod
    def _repo_owner(project: 'Project') -> str | None:
        repo = getattr(project, 'repo_full_name', '') or ''
        if '/' not in repo:
            return None
        return repo.split('/', 1)[0]

