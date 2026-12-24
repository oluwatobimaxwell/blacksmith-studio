"""`PullRequestMerge` — merging a ticket's or a chat's pull request, squashed, as the person: for the merge button and
for the teammate asked to merge it, by the same rule (`MergeReadiness`). A ticket closes with it (`MergedTicket`)."""

from __future__ import annotations

import logging
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.merge_readiness import MergeReadiness
from utils.refusal import Refusal

__all__ = ['MergeRefused', 'PullRequestMerge']

logger = logging.getLogger(__name__)


class MergeRefused(Refusal):
    """Why it did not merge, in words for the person or the teammate."""


class PullRequestMerge:
    def merge(self, *, actor: Any, subject: Any) -> PullRequest:
        """Read the pull request from GitHub, so the decision is on how it stands now; refuse it when it may not merge;
        else close its ticket and merge it as `actor`, never as the App (a merge by the bot reads as nobody deciding to
        ship), in one transaction, so the ticket stays open when GitHub will not merge. The merge is pinned to the
        head commit just read, the one the approval is of: a push in between makes GitHub refuse it, and nothing
        closes. Merged, it is marked so and sent at once; the webhook that follows reads the rest. Raises
        `MergeRefused`."""
        from apps.github.services.merged_ticket import MergedTicket
        from apps.github.services.task_pr_service import GithubNotConfigured, TaskPrService
        from apps.sprints.services import ActorContext, TaskMutationError
        from clients.github import GithubClientError

        pr = PullRequest.latest_for(subject)
        if pr is not None:
            self._refresh(pr)
        refusal = MergeReadiness.merge_refusal(pr, subject)
        if refusal:
            raise MergeRefused(refusal)
        try:
            with transaction.atomic():
                MergedTicket.close(actor, subject)
                TaskPrService().merge_pr(
                    actor=ActorContext(user=actor),
                    task=subject,
                    merge_method='squash',
                    number=pr.pr_number,
                    sha=pr.head_sha,
                )
        except (TaskMutationError, GithubNotConfigured) as exc:
            raise MergeRefused(exc.said) from exc
        except GithubClientError as exc:
            raise MergeRefused(self._github_refusal(exc)) from exc
        self._mark_merged(pr)
        return pr

    @staticmethod
    def _refresh(pr: PullRequest) -> None:
        from apps.github.services.pull_request_checks import PullRequestChecks
        from clients.github import GithubClientError

        try:
            PullRequestChecks().refresh(pr)
        except GithubClientError as exc:
            logger.warning('merge: could not read #%s from GitHub', pr.pr_number, exc_info=True)
            raise MergeRefused("GitHub didn't answer, so it could not be merged. Try again in a moment.") from exc
        if not pr.head_sha:
            raise MergeRefused("GitHub didn't say which commit the pull request is on. Try again in a moment.")

    @staticmethod
    def _mark_merged(pr: PullRequest) -> None:
        from apps.github.services.pull_request_checks import PullRequestChecks
        from apps.github.services.pull_request_service import PullRequestService

        pr.status, pr.merged_at = PullRequestStatus.MERGED, timezone.now()
        pr.save(update_fields=['status', 'merged_at', 'updated_at'])
        PullRequestChecks().publish(pr)
        PullRequestService.announce_ticket(pr)

    @staticmethod
    def _github_refusal(exc: Exception) -> str:
        """GitHub's reason, as a person reads it."""
        from clients.github import GithubForbiddenError, GithubValidationError

        if isinstance(exc, GithubValidationError) and exc.status_code == 409:
            return 'The pull request changed while it was merging. Look at its new commits before merging it.'
        if isinstance(exc, GithubValidationError):
            return f'GitHub would not merge it: {exc.message}' if exc.message else 'GitHub would not merge it.'
        if isinstance(exc, GithubForbiddenError):
            return 'GitHub did not allow this merge. Merge it on GitHub instead.'
        return "GitHub didn't answer. Try again in a moment."
