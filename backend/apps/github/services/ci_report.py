"""`CiReport` — where the CI checks on a ticket's or a chat's pull request stand, read now, for the developer's `ci_report` tool."""

from __future__ import annotations

from typing import Any

from apps.github.models import PullRequest
from apps.github.services.ci_failure_brief import CiFailureBrief
from apps.github.services.pull_request_checks import PullRequestChecks

__all__ = ['CiReport']


class CiReport:
    """Read from GitHub when the agent asks, not when somebody clicked: the
    agent calls it before fixing and again after pushing, and each time it
    gets the checks as they are."""

    def __init__(self, checks: PullRequestChecks | None = None, brief: CiFailureBrief | None = None) -> None:
        self._checks = checks or PullRequestChecks()
        self._brief = brief or CiFailureBrief()

    def for_task(self, task: Any) -> str:
        pr = PullRequest.latest_for(task)
        if pr is None:
            return 'No pull request is open for this work yet, so there are no CI checks to read.'
        self._checks.refresh(pr)
        return self.describe(pr)

    def describe(self, pr: PullRequest) -> str:
        if pr.checks is None:
            return (
                "The CI checks can't be read: the Blacksmith GitHub app does not have permission "
                'to read them. Say so in your summary and carry on without them.'
            )
        if not pr.checks:
            return 'No CI checks have run on the pull request yet.'
        if CiFailureBrief.failed(pr):
            return self._brief.write(pr)
        running = [check['name'] for check in CiFailureBrief.running(pr)]
        if running:
            return (
                f"No checks have failed. Still running: {', '.join(running)}. "
                "Do not wait for them: finish, and they will be read again when they are done."
            )
        return f'All {len(pr.checks)} CI checks passed.'
