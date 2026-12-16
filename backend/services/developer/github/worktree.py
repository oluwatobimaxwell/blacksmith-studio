"""`Worktrees` — a throwaway checkout of the ref under review.

A project has one checkout, kept current by `refresh`, which resets it
to the default branch. That is the right tree for reading a codebase
as it stands and the wrong one for reviewing a change: `Read` answers
with the file as it was before the branch touched it, `Grep` and `Glob`
search code the change has not reached, and a file the branch adds is
not on disk at all.

The way round that was to route every file through
`git show <head>:<path>` — a shell call per file, and a rule the agent
has to remember on every read. It costs turns, and when it is forgotten
the review is of the wrong code and nothing says so.

So the branch gets its own tree, beside the project's own and thrown
away after. `Read`, `Grep` and `Glob` then mean what they say.
"""

from __future__ import annotations

import logging
import shutil
import time
from contextlib import contextmanager, suppress
from pathlib import Path
from typing import Iterator

from services.developer.github.repository import GitError, Repository

__all__ = ['REVIEW_TREE', 'WORKTREE_DIR', 'Worktrees']

logger = logging.getLogger(__name__)

#: Beside the checkouts rather than inside one — git refuses a worktree
#: nested in its own working tree, and a sibling is one `rmtree` for
#: whoever is discarding the project.
WORKTREE_DIR = '.worktrees'

#: The tree a review reads from. A fixed name because there is one of
#: it: see `path`.
REVIEW_TREE = 'review'


class Worktrees:
    """Also the one place that knows where a throwaway tree lives.

    The layout is `.worktrees/<project>/<tree>` — a directory per
    project, holding that project's trees and nobody else's. It was
    flat once, every project's trees in one directory told apart by a
    name that began with the project's id, and that went wrong in two
    ways. Discarding a project removed the one path it could name and
    orphaned the rest, because nothing could enumerate a project's
    trees without parsing names. And a tree under `.worktrees` was
    somebody's, with no way to say whose short of the same parsing.

    Nested, a project's trees are a directory: one `rmtree` to discard
    them, one prefix to recognise them, and no name collision possible
    between two projects however their branches are called.
    """

    def __init__(self, checkout: Path | str) -> None:
        # Coerced rather than required: callers hand this whatever they
        # were holding, and a `str` that only fails once a review is
        # already running is a poor way to find out.
        self._checkout = Path(checkout)
        self._repo = Repository(self._checkout)

    @classmethod
    def root_for(cls, checkout: Path | str) -> Path:
        """Every throwaway tree belonging to one project.

        What `discard` removes, and the reason a project's trees are
        gathered under a directory of their own rather than scattered
        through a shared one.
        """
        checkout = Path(checkout)
        return checkout.parent / WORKTREE_DIR / checkout.name

    @classmethod
    def path_for(cls, checkout: Path | str, name: str) -> Path:
        """One named tree of that project's.

        `name` is a branch as often as not, and a branch has slashes
        in it. They would make directories, which is one more level
        for `rmtree` to walk and a name that no longer round-trips.
        """
        return cls.root_for(checkout) / name.replace('/', '-')

    @classmethod
    def sweep(cls, checkout: Path | str, *, older_than: float) -> list[Path]:
        """Remove a project's run trees nobody has touched in `older_than`
        seconds, and answer with what went.

        A run's trees are named after the run, so a run that died before
        its cleanup leaves a directory no later run will reuse. Swept
        rather than kept: the review tree is the only one with a fixed
        name, and it is left alone.
        """
        root = cls.root_for(checkout)
        if not root.is_dir():
            return []
        cutoff = time.time() - older_than
        gone: list[Path] = []
        for tree in root.iterdir():
            if tree.name == REVIEW_TREE or not tree.is_dir():
                continue
            with suppress(OSError):
                if tree.stat().st_mtime < cutoff:
                    shutil.rmtree(tree, ignore_errors=True)
                    gone.append(tree)
        return gone

    @property
    def path(self) -> Path:
        """Where this project's review tree goes.

        One per project, not one per run: `CheckoutLock` already gives
        a project's work to one worker at a time, and a name that
        varies per run leaves a directory behind for every crash.
        """
        return self.path_for(self._checkout, REVIEW_TREE)

    @contextmanager
    def at(self, ref: str) -> Iterator[Path | None]:
        """A tree checked out at `ref`, gone when the block ends.

        Yields `None` when one cannot be made — an unknown ref, a git
        that will not run. The caller decides what to do about it,
        because the answer is not the same everywhere: a review can say
        so and fall back to reading the base, and something that
        depends on the change being on disk should not pretend.
        """
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            self._repo.add_worktree(self.path, ref)
        except (GitError, OSError) as exc:
            logger.warning(
                'worktree: could not check out %s beside %s — %s',
                ref, self._checkout, exc,
            )
            yield None
            return
        try:
            yield self.path
        finally:
            self._repo.remove_worktree(self.path)
