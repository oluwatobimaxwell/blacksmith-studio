"""`TaskBranchSearch` — a ticket's code searched, for the studio's search."""

from __future__ import annotations

from dataclasses import dataclass, field

from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.projects.services.codebase_search import CodebaseSearch, FileMatches
from apps.sprints.models import ProjectSession, Task
from apps.sprints.utils.subject_ids import branch_of, project_of
from apps.users.models import CustomUser

__all__ = ['TaskBranchSearch', 'TaskSearchResults']


@dataclass(frozen=True)
class TaskSearchResults:
    query: str
    #: `machine` when the ticket's running sandbox was searched; `branch` when its branch was; `default_branch` before
    #: it has one the clone knows.
    scope: str
    files: list[FileMatches] = field(default_factory=list)
    total: int = 0
    truncated: bool = False


class TaskBranchSearch:
    def search(
        self, task: 'Task | ProjectSession', user: CustomUser, query: str, *, match_case: bool = False, regex: bool = False,
    ) -> TaskSearchResults:
        """The ticket's sandbox's code while one is running, what is not pushed included; else the ticket's branch as the
        project's clone last fetched it, which a push keeps current; the default branch before the ticket has a branch
        there."""
        from apps.sandboxes.services import SandboxCode

        on_machine = (
            SandboxCode().search(task, query, match_case=match_case, regex=regex)
        )
        if on_machine is not None:
            return TaskSearchResults(
                query=on_machine.query, scope='machine', files=on_machine.files, total=on_machine.total,
                truncated=on_machine.truncated,
            )
        search = CodebaseSearch(self._clone(task, user))
        branch = branch_of(task)
        branch_ref = f'refs/remotes/origin/{branch}' if branch else ''
        on_branch = bool(branch_ref) and search.has_ref(branch_ref)
        found = search.search(branch_ref if on_branch else 'HEAD', query, match_case=match_case, regex=regex)
        return TaskSearchResults(
            query=found.query,
            scope='branch' if on_branch else 'default_branch',
            files=found.files,
            total=found.total,
            truncated=found.truncated,
        )

    @staticmethod
    def _clone(task: 'Task | ProjectSession', user: CustomUser):
        from apps.projects.services.codebase_locator import CodebaseLocator
        from apps.projects.services.codebase_unavailable import CodebaseUnavailable

        resolved = CodebaseLocator.resolve(project_of(task))
        if isinstance(resolved, CodebaseUnavailable):
            raise CodebaseReadError(resolved.reason, resolved.message)
        return resolved
