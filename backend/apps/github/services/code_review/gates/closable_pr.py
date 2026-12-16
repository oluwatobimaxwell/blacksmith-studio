"""`ClosablePrGate` — the pull request has to be in a state that
means the work is real.

Not a judgement about the code, which is why it posts no comment and
raises the plain `TaskMutationError` the view layer already maps to a
400. The other gates in here speak as Lars; this one states a fact
about GitHub.
"""

from __future__ import annotations

from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.models import Task
from apps.sprints.services import TaskMutationError

__all__ = ['ClosablePrGate']


class ClosablePrGate:
    """Refuses to let a ticket move on when its pull request is in a
    state that means the work is not actually finished.

    A `draft` PR says "not ready to be read"; a `closed` one says the
    change was abandoned. Neither is a merge-friction case — those are
    workflow gaps, and the ticket has no business advancing on either.

    Lifted out of `TaskService._open_pr_warning`, which used to do two
    unrelated jobs on the `DONE` transition: return the "go merge this"
    hint, and hard-refuse these two states. The refusal has to run
    earlier once a walkthrough sits between review and done — otherwise
    an entire conversation happens on a ticket that was never going to
    close, and the apprentice only finds out at the end of it.

    Raises the plain `TaskMutationError` the view layer already maps to
    a 400. No Lars comment: unlike the review gates this is not a
    judgement about the work, it is a statement about the PR.
    """

    @staticmethod
    def check(task: Task, *, pr=None) -> None:
        """`pr` lets a caller that has already loaded the row hand it
        in — the done transition loads it for the merge reminder and
        would otherwise pay for the same row twice."""
        if not task.github_pr_number:
            return

        pr = pr or task.linked_pull_request()
        if pr is None:
            return

        if pr.status in (
            PullRequestStatus.DRAFT, PullRequestStatus.CLOSED,
        ):
            raise TaskMutationError(
                f'PR #{task.github_pr_number} is {pr.status}. '
                'Reopen or update it before closing the task.',
            )
