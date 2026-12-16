"""A project's commit, and a link the preview host can download it from."""

from __future__ import annotations

import logging

from apps.github.credentials import CredentialPurpose, CredentialRegistry, NoCredentialAvailable
from apps.projects.models import Project
from clients.github.client import GithubClient
from clients.github.errors import GithubClientError

from apps.previews.services.errors import SourceUnavailable
from apps.previews.services.source.source_commit import SourceCommit

logger = logging.getLogger(__name__)

__all__ = ['PreviewSource']


class PreviewSource:
    def __init__(self, project: Project) -> None:
        self._project = project

    def head(self) -> SourceCommit:
        """The default branch and its newest commit."""
        branch = self.default_branch()
        return self.commit(branch, branch=branch)

    def commit(self, sha: str, *, branch: str = '') -> SourceCommit:
        found = self._call(lambda client: client.get_commit(self._project.repo_full_name, sha))
        return SourceCommit(sha=found.sha or sha, branch=branch, message=found.message, author=found.author)

    def default_branch(self) -> str:
        return self._call(lambda client: client.get_repo(self._project.repo_full_name).default_branch)

    def read(self, path: str, ref: str) -> bytes | None:
        """A file's bytes at `ref`, or None where there is none: a folder, nothing at all, or one over a megabyte."""
        found = self._call(lambda client: client.get_contents(self._project.repo_full_name, path, ref))
        return found.data if found is not None and not found.is_dir else None

    def link(self, commit_sha: str) -> str:
        return self._call(lambda client: client.archive_link(self._project.repo_full_name, commit_sha))

    def _call(self, action):
        try:
            credential = CredentialRegistry().resolve(
                project=self._project, actor=None, purpose=CredentialPurpose.BACKGROUND,
            )
            return action(GithubClient(credential.token))
        except (NoCredentialAvailable, GithubClientError) as exc:
            logger.warning('previews: source unavailable for project=%s: %s', self._project.id, exc)
            raise SourceUnavailable() from exc
