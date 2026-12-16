"""`CiGate` — a ticket with a pull request closes only once its CI checks have passed.

Like `ClosablePrGate`, a fact about GitHub rather than a judgement about the code: the plain `TaskMutationError` the view
layer maps to a 400, with no comment on the ticket. The wording is `MergeReadiness`'s, so accepting and merging say it
the same way.
"""

from __future__ import annotations

from apps.sprints.models import Task
from apps.sprints.services import TaskMutationError

__all__ = ['CiGate']


class CiGate:
    @staticmethod
    def check(task: Task, *, pr=None) -> None:
        from apps.github.services.merge_readiness import MergeReadiness

        if not task.github_pr_number:
            return
        refusal = MergeReadiness.ci_refusal(pr if pr is not None else task.linked_pull_request())
        if refusal:
            raise TaskMutationError(refusal)
