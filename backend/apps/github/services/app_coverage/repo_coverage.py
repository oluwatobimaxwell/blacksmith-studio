"""`RepoCoverage` — make sure our App covers a project's repository, and
record the installation on the project.

A repository made a moment ago on an account whose installation is
limited to selected repositories is not in it, and nothing here would
ever work against it: no installation token, no reviews, no planning.
So it is added, with the owner's own token, which GitHub allows for a
repository they administer. Then the installation is read back from
the repository itself before anything is written, so what is recorded
is what GitHub says rather than what we hoped.

Safe to run again: a covered repository is a single read."""

from __future__ import annotations

import logging

from clients.github import GithubClient, GithubClientError

from apps.github.services.app_coverage.account_installation import AccountInstallation
from apps.github.services.app_coverage.errors import AppNotInstalled, CoverageUnknown, RepoNotCovered

logger = logging.getLogger(__name__)


class RepoCoverage:
    def cover(self, project) -> int:
        """The installation id covering `project`'s repository, recorded
        on the project. Raises an `AppCoverageError` saying why not."""
        repo = project.repo_full_name or ''
        installation_id = self._covering(repo)
        if installation_id is None:
            installation_id = self._add(project, repo)
        self._record(project, installation_id)
        return installation_id

    @staticmethod
    def _covering(repo: str) -> int | None:
        try:
            installation = GithubClient.as_app().get_repo_installation(repo)
        except GithubClientError as exc:
            raise CoverageUnknown(f'GitHub could not be asked about {repo}.') from exc
        return installation.id if installation else None

    def _add(self, project, repo: str) -> int:
        account = AccountInstallation.of(project.user)
        if not account.is_known:
            raise CoverageUnknown(f'GitHub could not be asked about {account.login}.')
        if not account.is_installed:
            raise AppNotInstalled(
                f'The GitHub App is not installed on {account.login or "the owner"}\'s account, '
                'so it cannot work on the trial repository. Install it on all repositories, then retry setup.'
            )
        try:
            client = GithubClient(self._owner_token(project))
            client.add_repo_to_installation(account.installation.id, client.get_repo(repo).id)
        except GithubClientError as exc:
            logger.warning('app coverage: could not add %s to installation %s — %s', repo, account.installation.id, exc.message[:200])
            raise RepoNotCovered(
                f'GitHub would not add {repo} to the GitHub App on {account.login}\'s account. '
                'Give the App access to all repositories, or add this one, then retry setup.'
            ) from exc
        installation_id = self._covering(repo)
        if installation_id is None:
            raise RepoNotCovered(f'GitHub still does not show the App on {repo}.')
        logger.info('app coverage: added %s to installation %s', repo, installation_id)
        return installation_id

    @staticmethod
    def _owner_token(project) -> str:
        from apps.github.services.connection_tokens import GithubConnectionTokenService

        token = GithubConnectionTokenService().for_user(project.user)
        if not token:
            raise AppNotInstalled('The trial owner\'s GitHub is no longer connected. Reconnect it, then retry setup.')
        return token

    @staticmethod
    def _record(project, installation_id: int) -> None:
        from apps.projects.models import SetupStep

        fields = []
        if project.github_installation_id != installation_id:
            project.github_installation_id = installation_id
            fields.append('github_installation_id')
        if project.setup_step == SetupStep.INSTALL_APP:
            project.setup_step = SetupStep.BUILD_SANDBOX
            fields.append('setup_step')
        if fields:
            project.save(update_fields=[*fields, 'updated_at'])
