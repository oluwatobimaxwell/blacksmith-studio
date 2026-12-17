"""GitHub-side steps for post-creation project setup.

Historically this service also committed a reviewer-workflow YAML
into the apprentice's repo and probed for its presence, because the
PR reviewer ran as a GitHub Action inside their repo. The reviewer
now runs backend-side (`services.developer`, dispatched from
`apps.github.services.code_review`) and posts under the App
installation token directly — so the workflow push + probe are gone.
What survives:

  - `fork_template` — the ceremony's Path-A entry (fork a template
    into the apprentice's account, cache the resulting repo name).
  - `discover_installation` — App-JWT one-call lookup for whether
    Lars is installed on the project's repo (used by the
    `detect-installation` view + as a self-heal on stale
    installation pointers).
"""

from __future__ import annotations

import logging

from apps.projects.models import Project, ProjectTemplate
from clients.github import GithubClient, GithubClientError

__all__ = ['RepoSetupService', 'RepoSetupError']

logger = logging.getLogger('apps.github.repo_setup')


class RepoSetupError(Exception):
    """Raised when a GitHub-side step in the repo setup ceremony fails. Its message is GitHub's, so it is for the log:
    the person is told `DETAIL`."""

    DETAIL = 'GitHub could not copy the template. Try again in a moment.'


class RepoSetupService:
    """Path-A fork + App-install lookup. Constructor takes whichever
    `GithubClient` matches the operation the caller is about to run
    — user-OAuth for the fork (the apprentice owns the destination
    account), App-JWT for the installation lookup (via
    `GithubClient.as_app`)."""

    def __init__(self, project: Project, gh_client: GithubClient) -> None:
        self._project = project
        self._gh = gh_client

    def fork_template(self, template: ProjectTemplate) -> str:
        try:
            return self._gh.fork_repo(template.source_repo_full_name)
        except GithubClientError as exc:
            raise RepoSetupError(exc.message) from exc

    def discover_installation(self) -> int | None:
        """One-call lookup: ask GitHub (as our App) whether Lars is
        installed on the project's repo and return the installation
        id.

        Uses App-JWT auth via `GET /repos/{owner}/{repo}/installation`
        — single round-trip, no repo enumeration, works regardless
        of whether the install is scoped to all repos or selected
        ones. Returns `None` when not installed, the App isn't
        configured, or the call fails (the `installation` webhook
        in `webhook_dispatch` remains the authoritative path for
        recording installs).
        """
        repo = self._project.repo_full_name or ''
        if not repo or '/' not in repo:
            return None
        try:
            app_client = GithubClient.as_app()
        except GithubClientError as exc:
            logger.warning(
                'discover_installation: App auth unavailable — %s',
                exc.message,
            )
            return None
        try:
            installation = app_client.get_repo_installation(repo)
        except GithubClientError as exc:
            logger.warning(
                'discover_installation(%s): %s (%s)',
                repo, exc.status_code, exc.message[:200],
            )
            return None
        return installation.id if installation else None
