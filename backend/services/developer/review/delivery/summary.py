"""`ReviewSummary` — a posted review, in the terms a person needs.

The narrow shape everything downstream reads: the task thread, the
notification, the realtime event. Deliberately not the findings
themselves — none of those surfaces render a finding, they render the
fact that a review happened and what it concluded.
"""

from __future__ import annotations

from dataclasses import dataclass

from services.developer.review.findings import FindingsResponse
from services.developer.review.publisher import REQUEST_CHANGES, Review

__all__ = ['ReviewSummary']


@dataclass(frozen=True, slots=True)
class ReviewSummary:
    pr_number: int
    pr_url: str
    summary: str
    findings_total: int
    inline_count: int
    summary_count: int
    requested_changes: bool
    verdict: str
    head_sha: str
    #: Of the last round's findings, how many this push never went
    #: near, and how many there were. Zero of zero on a first review.
    unaddressed: int = 0
    prior_findings: int = 0

    @classmethod
    def of(
        cls,
        *,
        findings: FindingsResponse,
        review: Review,
        verdict: str,
        pr_number: int,
        pr_url: str,
        head_sha: str,
        unaddressed: int = 0,
        prior_findings: int = 0,
    ) -> 'ReviewSummary':
        """`requested_changes` reads our own verdict, not the event
        that reached GitHub. GitHub downgrades a verdict on a pull
        request the App opened, and the apprentice should still be
        told they were asked for changes."""
        return cls(
            pr_number=pr_number,
            pr_url=pr_url,
            summary=findings.summary.strip(),
            findings_total=len(findings.findings),
            inline_count=review.inline_count,
            summary_count=review.summary_count,
            requested_changes=review.event == REQUEST_CHANGES,
            verdict=verdict,
            head_sha=head_sha,
            unaddressed=unaddressed,
            prior_findings=prior_findings,
        )
