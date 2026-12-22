from __future__ import annotations

from datetime import datetime

from django.db.models import Count

from apps.github.models import PullRequest, PullRequestStatus, ReviewResult, ReviewRound
from apps.projects.models import Project

from apps.projects.services.project_dashboard.result.code_metrics import CodeMetrics
from apps.projects.services.project_dashboard.result.review_outcomes import ReviewOutcomes


class CodeMetricsBuilder:
    def build(self, *, project: Project, start: datetime, end: datetime) -> CodeMetrics:
        return CodeMetrics(
            prs_opened=PullRequest.objects.filter(
                project=project, opened_at__gte=start, opened_at__lt=end,
            ).count(),
            prs_merged=PullRequest.objects.filter(
                project=project, status=PullRequestStatus.MERGED,
                merged_at__gte=start, merged_at__lt=end,
            ).count(),
            review_outcomes=self._review_outcomes(project=project, start=start, end=end),
        )

    @staticmethod
    def _review_outcomes(*, project: Project, start: datetime, end: datetime) -> ReviewOutcomes:
        rows = (
            ReviewRound.objects.filter(
                pull_request__project=project, posted_at__gte=start, posted_at__lt=end,
            )
            .values('result')
            .annotate(n=Count('id'))
            .order_by('result')
        )
        counts = {row['result']: row['n'] for row in rows}
        return ReviewOutcomes(
            approved=counts.get(ReviewResult.APPROVED, 0),
            changes_requested=counts.get(ReviewResult.CHANGES_REQUESTED, 0),
            pending_or_incomplete=(
                counts.get(ReviewResult.PENDING, 0) + counts.get(ReviewResult.INCOMPLETE, 0)
            ),
        )
