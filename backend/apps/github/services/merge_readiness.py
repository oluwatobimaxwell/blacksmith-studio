"""`MergeReadiness` — whether a pull request may merge from the app, and in words why not.

One rule for every way in: the merge button, the API and the teammate's `merge_pull_request` tool ask `merge_refusal`,
and closing a ticket asks `ci_refusal` (`CiGate`), so none can let through what another refuses. Merging a ticket's
pull request closes the ticket (`MergedTicket`), with every rule closing has. GitHub being able to merge is not enough:
it merges a pull request whose checks failed when no branch rule requires them.
"""

from __future__ import annotations

from typing import Any

from utils.plural import plural

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.ci_failure_brief import CiFailureBrief

__all__ = ['MergeReadiness']

#: What stops GitHub itself from merging, by its `mergeable_state`, as the person or the teammate is told it.
GITHUB_REFUSALS = {
    'dirty': 'It has conflicts with the base branch. Bring the branch up to date and resolve them first.',
    'behind': 'The branch is behind the base branch. Bring it up to date first.',
    'blocked': "The repository's branch rules block it, such as a required review on GitHub.",
    'draft': 'The pull request is still a draft. Mark it ready for review first.',
    'unknown': 'GitHub is still working out whether it can merge. Try again in a moment.',
}


class MergeReadiness:
    @staticmethod
    def ci_refusal(pr: PullRequest | None) -> str | None:
        """Why the CI checks stop the work moving on, or None when they pass, there are none, or the App may not read
        them (nothing to judge by, and GitHub's own rules still apply on merging)."""
        if pr is None:
            return None
        failed, running = len(CiFailureBrief.failed(pr)), len(CiFailureBrief.running(pr))
        if failed:
            return f"{plural(failed, 'CI check')} didn't pass. Fix them first: every check has to pass."
        if running:
            return f'CI is still checking the change ({plural(running, "check")} running). Wait for them to pass.'
        return None

    @classmethod
    def merge_refusal(cls, pr: PullRequest | None, subject: Any) -> str | None:
        """Why the pull request of `subject`, a ticket or a chat, may not merge now, or None when it may: open, a
        ticket's approval of the commit it is on, its checks passed, and GitHub able to merge it."""
        from apps.sprints.models import Task

        from apps.github.services.code_review import ReviewFreshness

        is_ticket = isinstance(subject, Task)
        if pr is None:
            return 'No pull request is open for this work yet.'
        if pr.status == PullRequestStatus.MERGED:
            return 'The pull request has already merged.'
        if pr.status != PullRequestStatus.OPEN:
            return f'The pull request is {pr.status}.'
        if refusal := cls._flow_refusal(subject):
            return refusal
        if is_ticket and ReviewFreshness.is_stale(subject, pr=pr):
            return 'The pull request has changed since it was approved. Its new commits have to be reviewed first.'
        return cls.ci_refusal(pr) or GITHUB_REFUSALS.get(pr.mergeable_state)

    @staticmethod
    def _flow_refusal(subject: Any) -> str:
        """On Flow, why the ticket, or a ticket the chat's pull request carries, may not merge yet, or ''."""
        from apps.sprints.flow.services import FlowEntry
        from apps.sprints.models import Task
        from apps.sprints.services.chats.session_tickets import SessionTickets

        tasks = [subject] if isinstance(subject, Task) else SessionTickets().carried(subject)
        for task in tasks:
            if refusal := FlowEntry.refusal_to_merge(task):
                return f'{task.code}: {refusal}' if task is not subject else refusal
        return ''
