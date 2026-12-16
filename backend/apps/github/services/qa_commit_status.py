"""`QaCommitStatus` — the ticket's QA, as a check on its pull request.

"Blacksmith QA" stays pending on the pull request's head commit until every test case is passed, with proof, by a
person. GitHub then blocks the merge wherever the repository's branch protection requires the check, so QA holds on
GitHub too, not only in the studio. A new push gets the check again, from the checklist as it stands.
"""

from __future__ import annotations

import logging

from clients.github import GithubClient, GithubClientError, GithubForbiddenError

__all__ = ['QaCommitStatus']

logger = logging.getLogger(__name__)


class QaCommitStatus:
    CONTEXT = 'Blacksmith QA'

    def __init__(self, *, client_factory=GithubClient.for_installation) -> None:
        self._client_factory = client_factory

    def publish(self, task) -> bool:
        """Report the ticket's QA on its pull request's head commit. False when there is nothing to report on, or
        GitHub refused: the App needs Commit statuses write access, which an installation has to accept."""
        from apps.github.models import PullRequest, PullRequestStatus
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
        from apps.sprints.utils.subject_ids import project_of

        pr = PullRequest.latest_for(task)
        project = project_of(task)
        checklist = QaChecklistService()
        if pr is None or pr.status not in (PullRequestStatus.OPEN, PullRequestStatus.DRAFT) or not pr.head_sha:
            return False
        if not project.github_installation_id or not checklist.gates(task):
            return False
        state, description = self._state(checklist.progress(task))
        try:
            self._client_factory(project.github_installation_id).set_commit_status(
                pr.repo_full_name, pr.head_sha, state=state, context=self.CONTEXT, description=description,
            )
        except GithubForbiddenError:
            logger.info('qa status: the App may not write commit statuses on %s', pr.repo_full_name)
            return False
        except GithubClientError:
            logger.warning('qa status: GitHub refused the QA check on %s', pr.repo_full_name, exc_info=True)
            return False
        return True

    @staticmethod
    def _state(progress) -> tuple[str, str]:
        if not progress.total:
            return 'pending', 'No test cases yet.'
        if not progress.left:
            return 'success', f'All {progress.total} test cases passed.'
        return 'pending', f'{progress.passed} of {progress.total} test cases passed.'
