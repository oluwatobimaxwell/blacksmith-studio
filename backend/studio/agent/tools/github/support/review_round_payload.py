"""`ReviewRoundPayload` — a pull request's review round as the agent reads it."""

from __future__ import annotations

from typing import Any

__all__ = ['ReviewRoundPayload']


class ReviewRoundPayload:
    @staticmethod
    def of(review_round) -> dict[str, Any]:
        return {
            'result': review_round.result,
            'findings_total': review_round.findings_total,
            'findings_by_severity': review_round.findings_by_severity,
            'commit_sha': review_round.commit_sha,
            'posted_at': review_round.posted_at.isoformat(),
            'model': review_round.model or None,
        }
