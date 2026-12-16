"""`MergedPrDone` — a ticket whose pull request is already merged closes without the checks in front of Done."""

from __future__ import annotations

from apps.ai.team_duties import TeamDuties
from apps.comments.agent_comments import AgentComments
from apps.sprints.models import Task
from utils.display_name import display_name

__all__ = ['MergedPrDone']


class MergedPrDone:
    """The checks in front of Done (the review, test cases, design review, CI, the walkthrough) are there to keep
    unfinished work out of the codebase. Once GitHub has merged the pull request, the work is in, and refusing Done
    only leaves the board wrong. So the move goes through, and the ticket says it went through without them."""

    @staticmethod
    def applies(task: Task) -> bool:
        """Whether the pull request the ticket names is merged, by any copy we keep of it: a chat's and a ticket's are
        apart, and the ticket's newest-opened pull request (`linked_pull_request`) may be another one altogether."""
        if not task.github_pr_number:
            return False
        from apps.github.models import PullRequest
        from apps.github.models.pull_request import PullRequestStatus

        return PullRequest.objects.filter(
            project_id=task.sprint.project_id, pr_number=task.github_pr_number, status=PullRequestStatus.MERGED,
        ).exists()

    @staticmethod
    def note(task: Task, *, user) -> None:
        AgentComments.post_on(
            task,
            agent_slug=TeamDuties.reviewer_slug(),
            body=(
                f'{display_name(user)} marked this ticket as done without its checks being passed. It was allowed because pull '
                f'request #{task.github_pr_number} is already merged on GitHub.'
            ),
        )
