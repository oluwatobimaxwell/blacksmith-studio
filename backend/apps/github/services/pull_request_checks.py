"""`PullRequestChecks` — a pull request's state and CI checks, read from GitHub and sent to its ticket."""

from __future__ import annotations

import logging
from typing import Any, Callable

from django.utils import timezone

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from clients.github import GithubCheck, GithubClient, GithubForbiddenError

__all__ = ['PullRequestChecks']

logger = logging.getLogger(__name__)

#: How a completed check's conclusion reads on the ticket.
PASSED = {'success'}
SKIPPED = {'skipped', 'neutral'}


class PullRequestChecks:
    """Webhook-fed: every push and every check that moves asks for a
    refresh, which reads GitHub whole and writes the answer down, so the
    ticket never shows a mix of old and new."""

    def __init__(self, client_for: Callable[[int], GithubClient] = GithubClient.for_installation) -> None:
        self._client_for = client_for

    def refresh(self, pr: PullRequest) -> bool:
        """Read, store and send. Answers whether GitHub is still working
        out if it can merge (`unknown`), so the caller can ask again soon."""
        installation_id = pr.project.github_installation_id
        if not installation_id or not pr.repo_full_name:
            return False
        client = self._client_for(installation_id)
        pull = client.get_pull_request(pr.repo_full_name, pr.pr_number)
        checks = self._checks(client, pr.repo_full_name, pull.head_sha)

        was = pr.status
        pr.status = PullRequestStatus.from_github(state=pull.state, merged=pull.merged, draft=pull.draft)
        pr.head_sha = pull.head_sha
        pr.base_ref = pull.base_ref or pr.base_ref
        pr.mergeable_state = pull.mergeable_state
        pr.checks = None if checks is None else [self._entry(check) for check in checks]
        pr.checked_at = timezone.now()
        pr.save(
            update_fields=['status', 'head_sha', 'base_ref', 'mergeable_state', 'checks', 'checked_at', 'updated_at']
        )
        self.publish(pr)
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        TaskStageRouter().after_ci(pr)
        if pr.status != was:
            from apps.github.services.pull_request_service import PullRequestService

            PullRequestService.announce_ticket(pr)
        return pull.mergeable_state == 'unknown'

    @staticmethod
    def _checks(client: GithubClient, repo: str, sha: str) -> list[GithubCheck] | None:
        """The checks on `sha`, or None when the App may not read them: it
        needs Checks and Commit statuses read access, which an installation
        has to accept."""
        from apps.github.services.qa_commit_status import QaCommitStatus

        if not sha:
            return []
        try:
            # Not our own QA check: it is the checklist, shown as its own step, not CI.
            return [check for check in client.list_checks(repo, sha) if check.name != QaCommitStatus.CONTEXT]
        except GithubForbiddenError:
            logger.info('github: the App may not read the checks on %s', repo)
            return None

    @staticmethod
    def snapshot(pr: PullRequest) -> dict[str, Any]:
        """What the ticket shows: the same for the endpoint and the socket."""
        return {
            'pr_number': pr.pr_number,
            'status': pr.status,
            'mergeable_state': pr.mergeable_state,
            'base_ref': pr.base_ref,
            'head_sha': pr.head_sha,
            'checks': pr.checks,
            'checked_at': pr.checked_at.isoformat() if pr.checked_at else None,
        }

    def publish(self, pr: PullRequest) -> None:
        """To the project of its ticket or its project session, for the page showing it. Never raises."""
        if not pr.task_id and not pr.session_id:
            return
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.utils.subject_ids import live_ids

        try:
            RealtimeBus.task_live.publish(pr.project_id, 'pull_request', **live_ids(pr), pull_request=self.snapshot(pr))
        except Exception:
            logger.warning('github: could not send the checks for %s', pr.pk, exc_info=True)

    @staticmethod
    def _entry(check: GithubCheck) -> dict[str, Any]:
        if check.status != 'completed':
            result = 'running'
        elif check.conclusion in PASSED:
            result = 'passed'
        elif check.conclusion in SKIPPED:
            result = 'skipped'
        else:
            result = 'failed'
        return {
            'name': check.name,
            'result': result,
            'url': check.url,
            'started_at': check.started_at,
            'completed_at': check.completed_at,
            # For reading what it said, when it is sent to be fixed.
            'id': check.id,
            'app': check.app,
        }
