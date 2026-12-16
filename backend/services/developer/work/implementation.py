"""`Implementation` — writing a ticket on its branch."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Iterator

from services.developer.checkout_lock import CheckoutBusy
from services.developer.github.manager import RepoUnavailable
from services.developer.github.repository import GitError, Repository
from services.developer.github.worktree import Worktrees
from services.developer.implement import (
    BranchUnavailable,
    Implementer,
    ImplementPass,
    LocalAgentRunner,
    RunTarget,
    RunWorkspace,
)
from services.developer.implement.prompt import branch_for
from services.developer.spend import Spend
from services.developer.work.context import WorkContext
from services.developer.work.done_events import BUSY, NO_CREDIT, DoneEvents

if TYPE_CHECKING:
    from apps.sprints.models import Task

__all__ = ['Implementation', 'STALE_TREE_SECONDS']

#: How long a run's tree may sit untouched before it is taken for a
#: crashed run's and removed.
STALE_TREE_SECONDS = 6 * 60 * 60


class Implementation:
    def __init__(self, work: WorkContext) -> None:
        self._work = work

    def watch(
        self,
        task: 'Task',
        *,
        author: str = 'A teammate',
        runner: Any = None,
        prompt: str | None = None,
        inbox: Any = None,
        run_id: str = '',
        pushed_before: bool = False,
    ) -> Iterator[dict[str, Any]]:
        """Write this ticket, one event per step, ending in `done`.

        `pushed_before`: a run of this ticket pushed to its branch, so a run
        that cannot fetch it stops rather than starting again from nothing.
        A branch only linked, and not on GitHub yet, is created by the first push.

        `inbox` is what the ticket's owner says to the agent while it works,
        for the runner this chooses; a runner handed in brings its own.
        `prompt` replaces the ticket's own brief, for going back to a change
        already pushed: the branch is continued either way.

        The checkout lock is held for `_workspace` and released before the
        agent starts, so it covers a clone rather than the whole run, and a
        second ticket waits behind a copy instead of dying behind an agent.

        `runner` is who does the writing, supplied by the caller because the
        one we want runs in a container of its own and needs `apps.sandboxes`,
        which this package must not import. Left out, the agent runs beside
        us over the shared sidecar.

        Busy and unavailable are `done` events too, not exceptions.
        """
        spend = self._work.spend(Spend.IMPLEMENT)
        if not spend.afford():
            yield DoneEvents.implemented(ImplementPass.refused(ImplementPass.NO_CREDIT, NO_CREDIT))
            return

        branch = branch_for(task)
        must_continue = pushed_before
        try:
            if runner is not None and runner.pushes:
                # A container that clones, continues and pushes through the
                # git gate. Nothing is cut on this side.
                workspace = self._targeted(branch, must_continue=must_continue)
            else:
                # A runner of its own means a container that clones for
                # itself, so there is nothing here for an agent tree to be for.
                workspace = self._workspace(
                    branch, with_agent_tree=runner is None, must_continue=must_continue, run_id=run_id,
                )
        except CheckoutBusy:
            yield DoneEvents.implemented(ImplementPass.refused(ImplementPass.BUSY, BUSY))
            return
        except (RepoUnavailable, BranchUnavailable) as exc:
            yield DoneEvents.implemented(ImplementPass.refused(ImplementPass.NO_REPO, str(exc)))
            return
        except GitError as exc:
            yield DoneEvents.implemented(
                ImplementPass.refused(ImplementPass.NO_REPO, self._work.checkout.refusal(exc)),
            )
            return

        yield from Implementer(
            task=task,
            workspace=workspace,
            runner=runner or LocalAgentRunner(
                tree=workspace.agent, spend=spend, inbox=inbox, session=self._work.session,
            ),
            author=author,
            prompt=prompt,
        ).watch()

    def _targeted(self, branch: str, *, must_continue: bool) -> RunTarget:
        """The branch to aim at, for a runner that works it in its own
        container. It clones from GitHub through the git gate, so the shared
        checkout is not touched and its lock not taken."""
        if not self._work.project.repo_full_name:
            raise RepoUnavailable('Project has no GitHub repo connected.')
        return RunTarget(branch=branch, must_continue=must_continue)

    def _workspace(
        self, branch: str, *, with_agent_tree: bool = True, must_continue: bool = False, run_id: str = '',
    ) -> RunWorkspace:
        """Everything a run needs from the shared checkout, taken while the
        lock is held and never needed again.

        Raises for each of the three ways this can fail, because the caller
        says something different about each: busy is "come back", no
        repository is "there is nowhere for this to go", and git refusing
        is ours.
        """
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                raise CheckoutBusy(BUSY)
            path = checkout.ensure_ready()
            # Under the lock, so nothing is mid-clone into a tree this
            # removes. Six hours is well past the longest a run may go.
            Worktrees.sweep(path, older_than=STALE_TREE_SECONDS)
            return RunWorkspace.prepare(
                checkout=path,
                branch=branch,
                base=Repository(path).head_branch(),
                remote_url=self._work.github.remote_url(),
                with_agent_tree=with_agent_tree,
                must_continue=must_continue,
                run_id=run_id,
            )
