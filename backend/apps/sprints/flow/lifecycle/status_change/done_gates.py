"""`DoneGates` — what stands between a ticket and Done, however it gets there: the board, the API, a chat."""

from __future__ import annotations

from apps.sprints.models import Task
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.signals import task_closing


class DoneGates:
    def check(self, task: Task, *, completion_note: str = '') -> str | None:
        """Raises when the ticket may not be closed; else returns the reminder that its pull request still needs
        merging, or None. `completion_note` is what `DoneGate` reads when the ticket has no pull request."""
        from apps.github.services.code_review import CiGate, DoneGate
        from apps.sprints.services.checks.design_review_service import DesignReviewService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        task_closing.send(sender=Task, task=task)
        # With QA on, the test cases stand between the ticket and Done.
        for refusal in (QaChecklistService().refusal_to_accept(task), DesignReviewService().refusal_to_accept(task)):
            if refusal:
                raise TaskMutationError(refusal)
        # Not on failing or unfinished CI.
        CiGate.check(task)
        DoneGate().check(task, completion_note=completion_note)
        return self.open_pr_warning(task)

    @staticmethod
    def open_pr_warning(task: Task) -> str | None:
        """A ticket closed with a linked pull request that still needs merging: the reminder to merge it. Accepting
        never merges by itself: merging is its own step after (`MergeReadiness`).

        None once the pull request is merged. A draft or closed one refuses the close, via `ClosablePrGate`: the work
        is not done. Read-only against the local database."""
        if not task.github_pr_number:
            return None

        from apps.github.models.pull_request import PullRequestStatus
        from apps.github.services.code_review import ClosablePrGate

        pr = task.linked_pull_request()
        if pr is None or pr.status == PullRequestStatus.MERGED:
            return None
        ClosablePrGate.check(task, pr=pr)
        return f'Task moved to done. Merge PR #{task.github_pr_number} on GitHub to publish the change.'
