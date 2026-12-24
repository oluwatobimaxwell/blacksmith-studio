"""`PullRequestMerged` — a Flow ticket with an open pull request closes only by merging it: a status change on its own
never makes unmerged work look shipped. The merge action closes it as part of merging; a pull request GitHub merged
already lets it through."""

from __future__ import annotations

from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class PullRequestMerged(BaseRule):
    forced_past = True

    def check(self, step: FlowStep) -> None:
        if step.move.merging or step.move.closing_merged:
            return
        pr = step.task.linked_pull_request()
        if pr is not None and pr.status == PullRequestStatus.OPEN:
            raise TaskMutationError(
                f'Its pull request #{pr.pr_number} is still open. Merge it from Deploy to finish the ticket.'
            )
