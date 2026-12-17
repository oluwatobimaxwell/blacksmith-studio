"""`PatchLanding` — the trusted half of a run.

Takes a patch the agent produced and turns it into a pushed branch:
apply, stage, commit, push. It is the only part of an implementation
run that touches a credential, and it never touches the tree the agent
worked in.

That separation is the point rather than a tidiness. Whatever wrote
the patch cannot commit, cannot name a remote, and cannot reach one —
it produced text, and this decides what becomes of it.
"""

from __future__ import annotations

import logging
from pathlib import Path

from services.developer.github.repository import Repository
from services.developer.implement.patch import RunPatch

__all__ = ['PatchLanding']

logger = logging.getLogger(__name__)

#: Whose name the commit is in. The teammate wrote it, and a commit
#: signed by the platform hides which of them did.
COMMIT_EMAIL = 'teammates@theblacksmith.studio'


class PatchLanding:
    def __init__(
        self, *, tree: Path, branch: str, remote_url: str, author: str,
    ) -> None:
        self._tree = tree
        self._branch = branch
        self._remote_url = remote_url
        self._author = author

    def land(self, patch: RunPatch, *, message: str) -> str | None:
        """Apply, commit, push. Answers with the commit's sha, or None
        when the patch holds nothing the branch does not already have.

        Raises `GitError` if the patch will not apply.
        """
        repo = Repository(self._tree)
        repo.apply_patch(patch.diff)

        if not repo.stage_all():
            return None

        sha = repo.commit(
            message, name=self._author, email=COMMIT_EMAIL,
        )
        repo.push(self._remote_url, self._branch)
        return sha
