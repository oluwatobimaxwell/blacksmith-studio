"""`ProjectCheckout` — a project's checkout on the shared volume, and its lock."""

from __future__ import annotations

import logging
import os
from contextlib import contextmanager
from pathlib import Path
from typing import TYPE_CHECKING, Iterator

from services.developer.checkout_lock import CheckoutLock
from services.developer.github.manager import GithubManager
from services.developer.github.repository import GitError, Repository
from services.developer.github.worktree import Worktrees

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['ProjectCheckout']

logger = logging.getLogger(__name__)


class ProjectCheckout:
    """Where a project's checkout lives, keeping it current, and holding it.

    It owns the one fact several modules used to each define for
    themselves: where a project's checkout is. Writes need the writable
    mount, which only the `codebase-explorer` container has; `backend`
    and the workers mount `/workspace` read-only and can read a checkout
    but not create or refresh one.
    """

    #: The shared volume. One definition: a second one that drifts puts two
    #: containers on different paths for the same checkout.
    ROOT = Path(os.environ.get('CODEBASE_WORKSPACE', '/workspace'))

    def __init__(self, project: 'Project', github: GithubManager) -> None:
        self._project = project
        self._github = github
        self._ready = False

    @classmethod
    def checkout_for(cls, project_id: object) -> Path:
        """Where a project's checkout lives, without needing one to ask.

        A classmethod because two callers want it before they have one:
        `discard`, which runs when the project is already gone, and
        whatever is working out where a project's trees live.
        """
        return cls.ROOT / str(project_id)

    @classmethod
    def discard(cls, project_id: object) -> bool:
        """Remove a checkout by id, whether or not the project still exists.

        The usual reason to call it is that the project is gone, archived
        or deleted, and there is no row left to build anything from.
        Idempotent: False means there was nothing there, which is the right
        answer for a second delivery of the same event. Takes no credential
        and runs no git.
        """
        # The throwaway trees live beside the checkout, not inside it, so
        # removing the checkout alone would leave them orphaned. One path
        # covers them all because a project's trees are its own directory.
        checkout = cls.checkout_for(project_id)
        Repository(Worktrees.root_for(checkout)).remove()
        removed = Repository(checkout).remove()
        logger.info('sandbox: discard %s — removed=%s', project_id, removed)
        return removed

    def cleanup(self) -> bool:
        """Remove this project's checkout. True when there was one."""
        return self.discard(self._project.id)

    @property
    def path(self) -> Path:
        """Where this project's checkout lives, whether or not it is there yet."""
        return self.checkout_for(self._project.id)

    @property
    def exists(self) -> bool:
        return (self.path / '.git').exists()

    def ensure_ready(self) -> Path:
        """A checkout that is present and current. Raises `RepoUnavailable`
        with a reason someone can act on.

        Done once per instance. A review reads and then publishes, and the
        publish half touches no files: refreshing again for it costs a
        whole-repository fetch and a `reset --hard` under an agent that may
        still be reading the tree.
        """
        if not self._ready:
            self._github.ensure_repo(self.path)
            self._ready = True
        return self.path

    @contextmanager
    def exclusive(self) -> Iterator[bool]:
        """The checkout, to ourselves for the length of a block.

        Held across a refresh and whatever reads the tree it rewrote.
        Yields False when another worker has it, which callers report
        rather than raise: a busy checkout is "come back later", not a
        failure.
        """
        with CheckoutLock(self._project.id).held() as won:
            yield won

    def refusal(self, exc: GitError) -> str:
        """A refusal a reader can act on, for a failure they cannot.

        A bare `GitError`'s message is a stderr tail naming a remote URL,
        and refusals are shown to whoever asked. `RepoUnavailable` already
        carries a readable one and does not come here.
        """
        logger.warning('checkout: git refused for project=%s — %s', self._project.id, exc)
        return GithubManager.COULD_NOT_PREPARE

    def sync(self) -> str:
        """Make the checkout current, and say where it landed.

        `''` when another job holds the checkout. Not a failure: that job
        is making it current too, which is the whole ask.
        """
        with self.exclusive() as won:
            if not won:
                logger.info('sync: %s is held by another job — leaving it to them', self._project.id)
                return ''
            self.ensure_ready()
            return Repository(self.path).head_sha()

    def head_branch(self) -> str:
        """Which branch the checkout is on."""
        return Repository(self.path).head_branch()
