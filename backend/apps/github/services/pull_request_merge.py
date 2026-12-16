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

__all__ = ['MergeRefused', 'PullRequestMerge']

logger = logging.getLogger(__name__)


class MergeRefused(Exception):
    """Why it did not merge, in words for the person or the teammate."""


class PullRequestMerge:
    def merge(self, *, actor: Any, subject: Any) -> PullRequest:
        """Read the pull request from GitHub, so the decision is on how it stands now; refuse it when it may not merge;
        else close its ticket and merge it as `actor`, never as the App (a merge by the bot reads as nobody deciding to
        ship), in one transaction, so the ticket stays open when GitHub will not merge. Merged, it is marked so and
        sent at once; the webhook that follows reads the rest. Raises `MergeRefused`."""
        from apps.sprints.services import ActorContext, TaskMutationError
        from clients.github import GithubClientError

        from apps.github.services.merged_ticket import MergedTicket
        from apps.github.services.task_pr_service import GithubNotConfigured, TaskPrService

        pr = PullRequest.latest_for(subject)
        if pr is not None:
            self._refresh(pr)
        refusal = MergeReadiness.merge_refusal(pr, subject)
        if refusal:
            raise MergeRefused(refusal)
        try:
            with transaction.atomic():
                MergedTicket.close(actor, subject)
                TaskPrService().merge_pr(actor=ActorContext(user=actor), task=subject, merge_method='squash')
        except (TaskMutationError, GithubNotConfigured) as exc:
            raise MergeRefused(str(exc)) from exc
        except GithubClientError as exc:
            raise MergeRefused(self._github_refusal(exc)) from exc
        self._mark_merged(pr)
        return pr

    @staticmethod
    def _refresh(pr: PullRequest) -> None:
        from clients.github import GithubClientError

        from apps.github.services.pull_request_checks import PullRequestChecks

        try:
            PullRequestChecks().refresh(pr)
        except GithubClientError:
            logger.warning('merge: could not read #%s from GitHub', pr.pr_number, exc_info=True)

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

        if isinstance(exc, GithubValidationError):
            return f'GitHub would not merge it: {exc.message}' if exc.message else 'GitHub would not merge it.'
        if isinstance(exc, GithubForbiddenError):
            return 'GitHub did not let Blacksmith Experience merge this pull request. Merge it on GitHub instead.'
        return "GitHub didn't answer. Try again in a moment."
