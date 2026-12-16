"""`RoundRecorder` — the review, written down.

Called once per pass, including the passes that failed. That is the
point of it: a round recorded as `incomplete` is how the done gate
learns that the last thing to happen on this commit was a review that
never finished, rather than reading the previous commit's approval
and letting the task close on it.

`result` is passed in rather than derived from the findings, because
only the caller knows whether an empty list means "read it, it is
clean" or "never got to read it". `Verdict` owns that distinction.
"""

from __future__ import annotations

import logging
from collections import Counter

from django.db import transaction
from django.utils import timezone

from apps.github.services.pull_request_service import PullRequestService
from apps.projects.models import Project

from services.developer.review.findings import Finding

__all__ = ['RoundRecorder']

logger = logging.getLogger(__name__)

#: What read the code, for the audit trail. Not a provider model id —
#: the agent chooses its own model per run and does not report which,
#: and a stale id in this column would be worse than an honest name
#: for the thing that ran.
REVIEWER = 'claude-code'


class RoundRecorder:
    def __init__(self, project: Project) -> None:
        self._project = project

    @transaction.atomic
    def record(
        self,
        *,
        pr_number: int,
        head_branch: str,
        head_sha: str,
        result: str,
        findings: list[Finding] | None = None,
        summary: str = '',
    ) -> None:
        """Stamp one round on the pull request row, creating it if
        this is the first time we have seen the PR."""
        found = findings or []
        pull_request = PullRequestService.get_or_create(
            project=self._project,
            pr_number=pr_number,
            head_branch=head_branch or '',
        )
        PullRequestService.apply_review_round(
            pull_request,
            commit_sha=head_sha,
            model=REVIEWER,
            findings_total=len(found),
            findings_by_severity=self.by_severity(found),
            mention_triggered=False,
            posted_at=timezone.now(),
            result=result,
            summary_text=summary,
            findings=[f.model_dump(mode='json') for f in found],
        )
        logger.info(
            'review: recorded round on PR #%s — %s, %s finding(s)',
            pr_number, result, len(found),
        )

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def by_severity(findings: list[Finding]) -> dict[str, int]:
        return dict(Counter(f.severity.label for f in findings))
