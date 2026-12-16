"""`Reviews` — reading a teammate's pull request, and answering on it."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import TYPE_CHECKING, Any, Callable

from services.developer.review.reviewer import CodeReviewer
from services.developer.spend import Spend
from services.developer.work.context import WorkContext

if TYPE_CHECKING:
    from apps.sprints.models import Task

    from services.developer.review.findings import FindingsResponse
    from services.developer.review.publisher import Review
    from services.developer.review.result import ReviewPass

__all__ = ['Reviews']

logger = logging.getLogger(__name__)


class Reviews:
    def __init__(self, work: WorkContext) -> None:
        self._work = work

    def review(
        self,
        task: 'Task',
        *,
        persona: str = '',
        on_start: Callable[[], None] | None = None,
        ground: Any = None,
        on_event: Callable[[dict], None] | None = None,
    ) -> 'ReviewPass':
        """Review the pull request `task` produced. Reads only.

        Always answers. `ReviewPass` carries which of the four endings this
        was: findings, a branch that had not moved, a pull request that
        could not be read, or an agent that gave us nothing. `BUSY` when
        another worker holds the checkout: the two of them cannot share one
        working tree, and the pass that waits is the one that can be retried.

        `ground` is where the review reads from: a container of its own
        when one is wanted, and a worktree beside the checkout otherwise.

        `on_start` fires the moment the checkout is ours and before a line
        is read, because whether this pass is waiting or working is only
        knowable in here.
        """
        from services.developer.review.result import ReviewPass

        checkout = self._work.checkout
        holds = ground is None or ground.needs_checkout
        with checkout.exclusive() as won:
            if not won:
                return ReviewPass(reason=ReviewPass.BUSY)
            path = checkout.ensure_ready()
            if on_start is not None:
                on_start()
            if holds:
                return self._read(task, path, persona, ground, on_event)

        # Out of the lock, and the read has not started. A ground with a
        # clone of its own stopped needing the checkout the moment it had
        # one, so holding it for the minutes that follow only stops the
        # next review of this project from starting.
        return self._read(task, path, persona, ground, on_event)

    def publish(
        self,
        task: 'Task',
        outcome: 'ReviewPass',
        *,
        persona: str = '',
        ground: Any = None,
    ) -> 'Review | None':
        """Deliver what `review()` came to: to GitHub, to the round, to the
        task thread and to whoever is waiting on it.

        Every write in the review path is on this side of the call, so
        `review()` on its own is genuinely a dry run.
        """
        checkout = self._work.checkout
        try:
            with checkout.exclusive() as won:
                if not won:
                    return None
                return self._reviewer(
                    task, cwd=checkout.ensure_ready(), persona=persona, ground=ground,
                ).publish(outcome)
        finally:
            # The phase that ends a review session. Closing this is what
            # takes the container away, which is why the read before it
            # could keep one.
            if ground is not None:
                ground.close()

    def publish_found(self, task: 'Task', findings: 'FindingsResponse', *, persona: str = '') -> 'Review | None':
        """Deliver a review a session already wrote, as a review this reads
        is delivered. Nothing is read, so the checkout is not needed."""
        reviewer = self._reviewer(task, cwd=self._work.checkout.path, persona=persona)
        outcome = reviewer.found(findings)
        return reviewer.publish(outcome) if outcome.ok else None

    def reply(self, task: 'Task', *, persona: str = '') -> str | None:
        """Answer the apprentice on this task's pull request thread, with
        the repository open so the answer can be checked before it is given."""
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return None
            return self._reviewer(task, cwd=checkout.ensure_ready(), persona=persona).reply()

    def _read(
        self,
        task: 'Task',
        checkout: Path,
        persona: str,
        ground: Any,
        on_event: Callable[[dict], None] | None = None,
    ) -> 'ReviewPass':
        """The read itself, and the one refusal that is not a fault.

        A node with no room, or GitHub still catching up with a new token,
        is the same sentence as a checkout somebody else is holding, so it
        comes back as `BUSY` and reaches the retry that already exists for
        that, rather than as a failed review.
        """
        from services.developer.container import NotYet
        from services.developer.review.result import ReviewPass

        try:
            return self._reviewer(
                task, cwd=checkout, persona=persona, ground=ground, on_event=on_event,
            ).review()
        except NotYet as exc:
            logger.info('review: not yet — %s', exc)
            return ReviewPass(reason=ReviewPass.BUSY)
        finally:
            if ground is not None:
                ground.close()

    def _reviewer(
        self,
        task: 'Task',
        *,
        cwd: Path,
        persona: str = '',
        ground: Any = None,
        on_event: Callable[[dict], None] | None = None,
    ) -> CodeReviewer:
        """The checkout is made current by the caller, under the lock, so
        there is no path that reviews a stale one."""
        return CodeReviewer(
            task, cwd=cwd, github=self._work.github,
            persona=persona, spend=self._work.spend(Spend.REVIEW),
            ground=ground, on_event=on_event, session=self._work.session,
        )
