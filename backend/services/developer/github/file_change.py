"""`FileChange` and `LocalFileChanges` — one file's change, read off disk.

The studio shows a file an agent changed. GitHub can say only once there
is a pull request; the change is on this machine before that, in the
agent's working tree while it writes and on the ticket's branch once it
is pushed. This reads it from there, in the shape GitHub gives a file.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path, PurePosixPath

from services.developer.github.repository import Repository
from services.developer.github.worktree import Worktrees

__all__ = ['FileChange', 'LocalFileChanges']

#: The suffix of the tree an agent writes in, beside the branch's own. `RunWorkspace` names it.
AGENT_TREE_SUFFIX = '--agent'


@dataclass(frozen=True)
class FileChange:
    path: str
    status: str
    additions: int
    deletions: int
    #: From the first hunk on, as GitHub gives it: no `diff --git` or `---`/`+++` lines.
    patch: str

    @classmethod
    def from_diff(cls, path: str, diff: str) -> 'FileChange | None':
        """A `git diff` of one file, or None when it says nothing changed."""
        lines = diff.splitlines()
        first = next((i for i, line in enumerate(lines) if line.startswith('@@')), len(lines))
        header, hunks = lines[:first], lines[first:]
        status = 'modified'
        if any(line.startswith('new file mode') for line in header) or '--- /dev/null' in header:
            status = 'added'
        elif any(line.startswith('deleted file mode') for line in header) or '+++ /dev/null' in header:
            status = 'removed'
        # An empty file created or deleted has no hunks, and is still a change.
        if not hunks and status == 'modified':
            return None
        return cls(
            path=path,
            status=status,
            additions=sum(1 for line in hunks if line.startswith('+')),
            deletions=sum(1 for line in hunks if line.startswith('-')),
            patch='\n'.join(hunks),
        )


class LocalFileChanges:
    def __init__(self, checkout: Path) -> None:
        self._checkout = Path(checkout)

    def change(self, *, branch: str, path: str) -> FileChange | None:
        """What the ticket's branch did to `path`: the agent's tree first,
        which has what it is writing now, then the branch as pushed."""
        if not branch or not self.is_safe(path):
            return None
        return self._in_agent_tree(branch, path) or self._on_branch(branch, path)

    def _in_agent_tree(self, branch: str, path: str) -> FileChange | None:
        tree = Worktrees.path_for(self._checkout, f'{branch}{AGENT_TREE_SUFFIX}')
        if not (tree / '.git').exists():
            return None
        return FileChange.from_diff(path, Repository(tree).working_diff(path))

    def _on_branch(self, branch: str, path: str) -> FileChange | None:
        repo = Repository(self._checkout)
        base = repo.head_branch()
        if not base:
            return None
        for ref in (branch, f'origin/{branch}'):
            if repo.has_ref(ref):
                return FileChange.from_diff(path, repo.diff_since(base, ref, path))
        return None

    @staticmethod
    def is_safe(path: str) -> bool:
        """A path inside the repository: relative, and never climbing out of it."""
        parts = PurePosixPath(path).parts
        return bool(parts) and not PurePosixPath(path).is_absolute() and '..' not in parts
