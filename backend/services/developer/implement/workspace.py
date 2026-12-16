"""`RunWorkspace` — the ground one run stands on.

Two trees and the three facts a run needs about its project, all taken
while the checkout lock is held and none of them needing it again.
That is the whole point of the class: everything that contends is
gathered here, in the seconds it takes to clone, so the ten minutes
that follow contend with nothing.

Both trees are clones rather than git worktrees. A worktree keeps its
index and its refs inside the checkout's `.git`, so a run working in
one is still reading a directory that the next `refresh` rewrites —
which is exactly the coupling this removes. A clone carries its own
`.git` and stops caring about where it came from.

Why two. `agent` is disposable and will one day be a container's,
reachable by something we do not trust with a credential. `landing` is
ours: it is where the patch is applied, committed and pushed from. The
pair is what makes the seam real rather than notional, because the
trusted half never sees the tree the agent touched.
"""

from __future__ import annotations

import logging
import shutil
from dataclasses import dataclass, replace
from uuid import uuid4
from pathlib import Path

from services.developer.github.repository import GitError, Repository
from services.developer.github.worktree import Worktrees

__all__ = ['BranchUnavailable', 'RunWorkspace']

logger = logging.getLogger(__name__)

#: Suffixed rather than nested. `.worktrees/<project>/<tree>` is the
#: layout the sidecar's own containment check reads, and a third level
#: would be refused as "not one project's own tree".
AGENT_SUFFIX = '--agent'


class BranchUnavailable(GitError):
    """The ticket's branch has been pushed before and could not be fetched.
    Its message is written for whoever is watching the ticket."""


@dataclass(frozen=True)
class RunWorkspace:
    #: Where the patch is applied, committed and pushed from.
    landing: Path
    #: Where the agent works. Disposable, and never pushed from.
    agent: Path
    branch: str
    base: str
    remote_url: str
    #: The branch had been pushed before, and this continues it.
    continued: bool = False

    @classmethod
    def prepare(
        cls,
        *,
        checkout: Path,
        branch: str,
        base: str,
        remote_url: str,
        with_agent_tree: bool = True,
        must_continue: bool = False,
        run_id: str = '',
    ) -> 'RunWorkspace':
        """Clone both trees from the checkout, on `branch`.

        Call this holding the checkout lock, and release it as soon as
        it returns. It is the only part of a run that reads the shared
        checkout, and it takes about as long as a local copy.

        Both trees start at the same commit because both are cloned
        from the same checkout in the same breath. That is what makes
        the patch apply: a diff is only meaningful against the tree it
        was taken from.

        `with_agent_tree` is False when the agent works in a container
        of its own, which clones for itself out of a read-only mount.
        Cutting one here as well would be a clone and a directory per
        run that nothing ever opens — and the local runner, which does
        need it, is the only reason this is a flag rather than gone.

        `must_continue` says the branch has been pushed before. A run
        that cannot fetch it then stops rather than starting over from
        the base, which would write the ticket again from nothing and
        leave its earlier work behind.

        The trees are named after the run, not the branch. Named after the
        branch, every attempt at a ticket shared one directory, and an
        earlier attempt's late cleanup removed a later one's tree.
        """
        name = run_id or uuid4().hex
        made = cls(
            landing=Worktrees.path_for(checkout, name),
            agent=Worktrees.path_for(checkout, f'{name}{AGENT_SUFFIX}'),
            branch=branch, base=base, remote_url=remote_url,
        )
        made = replace(made, continued=must_continue)
        try:
            continued = made._clone(made.landing, checkout)
            if with_agent_tree:
                made._clone(made.agent, checkout)
        except Exception:
            # Half a workspace is no workspace, and the caller is
            # about to be told the run could not start. Leaving the
            # other tree behind would have the next attempt clone
            # over it.
            made.discard()
            raise
        return replace(made, continued=continued)

    def discard(self) -> None:
        """Both trees gone. Never raises: this runs in a `finally`,
        and a cleanup that fails the run it was cleaning up after is
        worse than a directory left on disk."""
        for tree in (self.agent, self.landing):
            shutil.rmtree(tree, ignore_errors=True)

    def __enter__(self) -> 'RunWorkspace':
        return self

    def __exit__(self, *_: object) -> None:
        self.discard()

    # ── effect ─────────────────────────────────────────────────────

    def _clone(self, tree: Path, checkout: Path) -> bool:
        """One tree, cloned from the checkout and put on the branch.

        Cloned from the local directory rather than from the remote:
        the checkout is already current, and a second network fetch
        per run would pay twice for the same bytes. The branch itself
        is fetched when it has been pushed before, so a fix or a second
        attempt continues it rather than replacing it.
        """
        shutil.rmtree(tree, ignore_errors=True)
        repo = Repository(tree)
        repo.clone(str(checkout))
        if repo.fetch_branch(self.remote_url, self.branch):
            repo.continue_branch(self.branch)
            return True
        if self.continued:
            raise BranchUnavailable(
                f'The work already pushed to {self.branch} could not be fetched, so this did not '
                'start: it would have begun again from nothing. Try again in a moment.',
            )
        repo.start_branch(self.branch, self.base)
        return False
