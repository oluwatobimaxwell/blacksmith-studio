from __future__ import annotations

from dataclasses import dataclass

from apps.projects.services.project_dashboard.result.review_outcomes import ReviewOutcomes


@dataclass(frozen=True)
class CodeMetrics:
    prs_opened: int
    prs_merged: int
    review_outcomes: ReviewOutcomes
