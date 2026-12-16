"""`ProjectBranchFiles` — a project's repository as one of its branches has it, read from GitHub a folder at a time.

The project's explorer reads the clone on disk, which follows the default branch. An environment deploys a branch of
its own, so picking its Compose file reads that branch instead."""

from __future__ import annotations

import logging

from apps.projects.models import Project
from apps.projects.services.codebase_file_service import (
    CodebaseFileService,
    CodebaseReadError,
    DirEntry,
    DirListing,
)
from clients.github import GithubClient, GithubClientError, GithubContents

from apps.github.services.task_branch_service import GithubNotConfigured, _ensure_github_configured

logger = logging.getLogger(__name__)

__all__ = ['ProjectBranchFiles']

#: GitHub's entry types as the explorer names them. A submodule is another repository and is left out.
ENTRY_TYPES = {'dir': 'dir', 'file': 'file', 'symlink': 'file'}


class ProjectBranchFiles:
    def __init__(self, *, github_client_factory=GithubClient.for_installation) -> None:
        self._github_client_factory = github_client_factory

    @staticmethod
    def listing(contents: GithubContents, parts: tuple[str, ...]) -> DirListing:
        """A folder GitHub answered with, as the explorer lists one: folders first, by name, what it hides left out."""
        if not contents.is_dir:
            raise CodebaseReadError('not_a_directory', 'That path is a file, not a folder.')
        entries = [
            DirEntry(name=entry.name, type=ENTRY_TYPES[entry.type], size_bytes=entry.size if entry.type != 'dir' else 0)
            for entry in contents.entries
            if entry.type in ENTRY_TYPES
        ]
        return CodebaseFileService.listing('/'.join(parts), entries)

    @staticmethod
    def parts(path: str | None) -> tuple[str, ...]:
        """The path's parts from the repository root. A path that tries to step out of it is refused before anything is
        asked of GitHub, and one the explorer hides is not there."""
        parts = tuple(part for part in (path or '').strip().strip('/').split('/') if part not in ('', '.'))
        if '..' in parts:
            raise CodebaseReadError('outside_repository', 'That path is not inside this repository.')
        return parts

    def list_dir(self, project: Project, branch: str, path: str = '') -> DirListing:
        """One folder of `branch`, or of the default branch when it is empty."""
        parts = self.parts(path)
        if CodebaseFileService.hides(parts, is_dir=True):
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        try:
            repo_full_name, installation_id = _ensure_github_configured(project)
            client = self._github_client_factory(installation_id)
            ref = branch or client.get_repo(repo_full_name).default_branch
            contents = client.get_contents(repo_full_name, '/'.join(parts), ref)
        except GithubNotConfigured as exc:
            raise CodebaseReadError('no_github', str(exc)) from exc
        except GithubClientError:
            logger.warning('branch files: GitHub refused a read of %s on %s', branch, project.pk, exc_info=True)
            raise CodebaseReadError('github_error', 'GitHub could not be reached. Try again in a moment.') from None
        if contents is None:
            raise CodebaseReadError('not_found', f'There is nothing at that path on {branch or "the default branch"}.')
        return self.listing(contents, parts)
