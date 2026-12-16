"""`InReviewGate` — is there anything here to review?

Refuses the `IN_REVIEW` transition when there is nothing to read: no
branch, no pull request, a stale one, or an empty diff. A review of
nothing costs a worker several minutes and teaches the apprentice
that the button does not really do anything.

Runs inside `TaskService.set_task_status`, lazily imported so
`apps/sprints` takes no module-level dependency on `apps/github`.
Refusals raise a `TaskMutationError` subclass, which the view layer
already maps to a 400 with the message surfaced to the frontend, and
post a Lars comment on the task saying what is missing — the message
alone disappears with the toast.
"""

from __future__ import annotations

import logging
from typing import ClassVar

from apps.sprints.models import Task
from apps.sprints.services import TaskMutationError
from clients.github import (
    GithubClient,
    GithubClientError,
    GithubNotFoundError,
)

from apps.github.services.code_review.gates.base import Gate

__all__ = ['InReviewGate', 'InReviewGateError']

logger = logging.getLogger('apps.github.code_review.gates')


class InReviewGateError(TaskMutationError):
    """Raised when an `IN_REVIEW` transition is refused.

    Subclasses `TaskMutationError` so the existing view-layer except
    handler maps it to a 400 without changes — the frontend already
    surfaces the message string as inline feedback.
    """


class InReviewGate(Gate):
    """Checks the four preconditions for a meaningful review run.

    Posts a Lars TaskComment on the first failing check and raises.
    Doesn't run all four checks — first failure short-circuits, since
    later checks depend on earlier ones being true (no point asking
    GitHub about a PR number that doesn't exist on the task).
    """

    # Posted as Lars when a check fails. The slug matches StaffAgent's
    # slug so the TaskComment renders with Lars's name and avatar.
    NAME: ClassVar[str] = 'in_review_gate'

    def _error(self, *, body: str, reason: str) -> Exception:
        return InReviewGateError(reason)

    def check(self, task: Task) -> None:
        if not task.github_branch:
            self.refuse(
                task,
                body=(
                    "I can't review this until there's a branch attached. "
                    "Cut a branch for this task first — click **Create "
                    "branch** on the task card, then push your work to "
                    "it and open a PR."
                ),
                reason='task has no branch',
            )

        if not task.github_pr_number:
            self.refuse(
                task,
                body=(
                    f"Branch `{task.github_branch}` is attached, but no "
                    "PR is linked to this task yet. Open a PR for the "
                    "branch (or link an existing one with **Link PR** "
                    "on the task card) before moving this to In Review."
                ),
                reason='task has no PR',
            )

        project = task.sprint.project
        if not project.repo_full_name or not project.github_installation_id:
            # Not the apprentice's fault — project isn't fully wired
            # to GitHub. Don't post a Lars comment for an infra issue;
            # raise so the status move blocks until ops fixes it.
            raise InReviewGateError(
                'Project is not connected to GitHub yet — finish '
                'GitHub setup before moving tasks to In Review.',
            )

        gh = GithubClient.for_installation(project.github_installation_id)
        pr_number = int(task.github_pr_number)

        try:
            pr = gh.get_pull_request(project.repo_full_name, pr_number)
        except GithubNotFoundError:
            self.refuse(
                task,
                body=(
                    f"I can't find PR #{pr_number} on "
                    f"`{project.repo_full_name}` — it may have been "
                    "deleted or you don't have access. Link the right "
                    "PR on the task card."
                ),
                reason='PR not found on GitHub',
            )
        except GithubClientError:
            logger.exception(
                'in_review_gate: GitHub lookup failed for %s#%s',
                project.repo_full_name, pr_number,
            )
            raise InReviewGateError(
                "I couldn't reach GitHub to check the PR. Try again "
                'in a moment.',
            )

        if pr.state != 'open':
            self.refuse(
                task,
                body=(
                    f"PR #{pr_number} is **{pr.state}**. There's "
                    "nothing for me to review on a closed PR — reopen "
                    "it (or link a different PR) before moving this "
                    "to In Review."
                ),
                reason=f'PR is {pr.state}',
            )

        try:
            file_count = gh.count_pull_request_files(
                project.repo_full_name, pr_number,
            )
        except GithubClientError:
            logger.exception(
                'in_review_gate: file count failed for %s#%s',
                project.repo_full_name, pr_number,
            )
            raise InReviewGateError(
                "I couldn't reach GitHub to check the PR's diff. "
                'Try again in a moment.',
            )

        if file_count == 0:
            self.refuse(
                task,
                body=(
                    f"PR #{pr_number} has no changes against "
                    f"`{pr.base_ref}` — push at least one commit "
                    "before moving this to In Review."
                ),
                reason='PR diff is empty',
            )


