"""`TaskBranchFiles` — a ticket's branch, read for a browser.

The project's explorer reads the clone on disk, which follows the
default branch. A ticket's work is on its own branch, pushed from a
sandbox that is gone once the run ends, so this reads that branch from
GitHub instead: one request per folder opened or file read, and the
explorer's own rules for what is shown and what is too big.
"""

from __future__ import annotations

import logging

from apps.projects.services.codebase_file_service import (
    CodebaseFileService,
    CodebaseReadError,
    DirListing,
    FileContent,
)
from apps.sprints.models import ProjectSession, Task
from apps.sprints.utils.subject_ids import branch_of, project_of
from clients.github import GithubClient, GithubClientError, GithubContents

from apps.github.services.project_branch_files import ProjectBranchFiles
from apps.github.services.task_branch_service import GithubNotConfigured, _ensure_github_configured

logger = logging.getLogger(__name__)

__all__ = ['TaskBranchFiles']


class TaskBranchFiles:
    def __init__(self, *, github_client_factory=GithubClient.for_installation) -> None:
        self._github_client_factory = github_client_factory

    def list_dir(self, task: 'Task | ProjectSession', path: str = '') -> DirListing:
        """One folder of the branch of a ticket or a project session: a ticket's sandbox's while one is running, which
        has what is not pushed yet; the default branch's until it has a branch of its own."""
        from apps.sandboxes.services import SandboxCode

        parts = ProjectBranchFiles.parts(path)
        if CodebaseFileService.hides(parts, is_dir=True):
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        on_machine = SandboxCode().entries(task, parts)
        if on_machine is not None:
            return on_machine
        return ProjectBranchFiles.listing(self._read(task, parts), parts)

    def read_file(self, task: 'Task | ProjectSession', path: str) -> FileContent:
        """One file of the branch, whole, or a refusal saying why not: as the
        ticket's sandbox has it when it differs from GitHub, which has the rest."""
        from apps.sandboxes.services import SandboxCode

        parts = ProjectBranchFiles.parts(path)
        if not parts or CodebaseFileService.hides(parts, is_dir=False):
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        on_machine = SandboxCode().file(task, parts)
        if on_machine is not None:
            return on_machine
        contents = self._read(task, parts)
        if contents.is_dir:
            raise CodebaseReadError('is_a_directory', 'That path is a folder, not a file.')
        if not contents.is_file:
            raise CodebaseReadError('not_a_file', 'This is a link to somewhere else, so there is nothing to show here.')
        CodebaseFileService.require_shown_size(contents.size, path)
        if contents.data is None:
            raise CodebaseReadError('too_large', 'This file is too big to show here. Open it on GitHub.')
        return CodebaseFileService.content('/'.join(parts), contents.data)

    def _read(self, task: 'Task | ProjectSession', parts: tuple[str, ...]) -> GithubContents:
        """The path on the ticket's branch. Before the ticket has a branch, and once its branch is deleted after its
        pull request merged, the work is on the default branch, so that is read instead. A path missing from a branch
        that is still there stays missing: the default branch's copy is not this ticket's work."""
        path = '/'.join(parts)
        try:
            branch = branch_of(task)
            repo_full_name, installation_id = _ensure_github_configured(project_of(task))
            client = self._github_client_factory(installation_id)
            contents = client.get_contents(repo_full_name, path, branch) if branch else None
            if contents is None and (not branch or not client.branch_exists(repo_full_name, branch)):
                contents = client.get_contents(repo_full_name, path, client.get_repo(repo_full_name).default_branch)
        except GithubNotConfigured as exc:
            raise CodebaseReadError('no_github', str(exc)) from exc
        except GithubClientError:
            logger.warning('branch files: GitHub refused a read for %s', task.pk, exc_info=True)
            raise CodebaseReadError('github_error', 'GitHub could not be reached. Try again in a moment.') from None
        if contents is None:
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        return contents
