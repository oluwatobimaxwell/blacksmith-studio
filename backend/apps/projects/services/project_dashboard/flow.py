from __future__ import annotations

import statistics
from datetime import date, datetime

from django.db.models import Count, OuterRef, Subquery

from apps.github.models import PullRequest, PullRequestStatus
from apps.projects.models import Project
from apps.sprints.models import (
    Sprint,
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskStatus,
)
from utils import time_buckets
from utils.nearest_rank import nearest_rank

from apps.projects.services.project_dashboard.result import CycleTime, FlowMetrics, ThroughputPoint, WorkInProgress


class FlowMetricsBuilder:
    def build(
        self, *, project: Project, start: datetime, end: datetime,
        date_from: date, date_to: date, granularity: str,
    ) -> FlowMetrics:
        return FlowMetrics(
            cycle_time=self._cycle_time(project=project, start=start, end=end),
            wip=self._work_in_progress(project=project),
            throughput=self._throughput(
                project=project, start=start, end=end,
                date_from=date_from, date_to=date_to, granularity=granularity,
            ),
        )

    # ── cycle time ───────────────────────────────────────────────────

    @staticmethod
    def _cycle_time(*, project: Project, start: datetime, end: datetime) -> CycleTime:
        # The event log is the only record of when work started; a
        # task that skipped in_progress falls back to its creation.
        first_start = (
            SprintEvent.objects.filter(
                task=OuterRef('pk'),
                action=SprintEventAction.TASK_STATUS_CHANGED,
                payload__to=TaskStatus.IN_PROGRESS,
            )
            .order_by('created_at')
            .values('created_at')[:1]
        )
        rows = (
            Task.objects.filter(
                sprint__project=project, status=TaskStatus.DONE,
                completed_at__gte=start, completed_at__lt=end,
            )
            .annotate(_started_at=Subquery(first_start))
            .values_list('created_at', '_started_at', 'completed_at')
        )
        hours = sorted(
            max(0.0, (completed - (started or created)).total_seconds() / 3600)
            for created, started, completed in rows
        )
        if not hours:
            return CycleTime(median_hours=None, p90_hours=None, sample_size=0)
        p90 = nearest_rank(hours, 0.9)
        return CycleTime(
            median_hours=round(statistics.median(hours), 1),
            p90_hours=round(p90, 1),
            sample_size=len(hours),
        )

    # ── work in progress ─────────────────────────────────────────────

    @staticmethod
    def _work_in_progress(*, project: Project) -> WorkInProgress | None:
        sprint = Sprint.objects.filter(project=project, status=SprintStatus.ACTIVE).first()
        if sprint is None:
            return None
        stats = sprint.task_stats()
        return WorkInProgress(
            sprint_id=sprint.id,
            sprint_number=sprint.number,
            sprint_name=sprint.name,
            todo=stats['todo'],
            in_progress=stats['in_progress'],
            # A walkthrough is a review that happens out loud; QA and a
            # design review are the checks after it. All are the work
            # waiting on a verdict.
            in_review=stats['in_review'] + stats['walkthrough'] + stats['qa'] + stats['design_review'],
            blocked=stats['blocked'],
        )

    # ── throughput ───────────────────────────────────────────────────

    @classmethod
    def _throughput(
        cls, *, project: Project, start: datetime, end: datetime,
        date_from: date, date_to: date, granularity: str,
    ) -> tuple[ThroughputPoint, ...]:
        trunc = time_buckets.trunc_for(granularity)
        started = cls._per_bucket(
            SprintEvent.objects.filter(
                sprint__project=project,
                action=SprintEventAction.TASK_STATUS_CHANGED,
                payload__to=TaskStatus.IN_PROGRESS,
                created_at__gte=start, created_at__lt=end,
            ),
            trunc('created_at'),
            Count('task_id', distinct=True),
        )
        shipped = cls._per_bucket(
            Task.objects.filter(
                sprint__project=project, status=TaskStatus.DONE,
                completed_at__gte=start, completed_at__lt=end,
            ),
            trunc('completed_at'),
            Count('id'),
        )
        merged = cls._per_bucket(
            PullRequest.objects.filter(
                project=project, status=PullRequestStatus.MERGED,
                merged_at__gte=start, merged_at__lt=end,
            ),
            trunc('merged_at'),
            Count('id'),
        )
        return tuple(
            ThroughputPoint(
                bucket=bucket,
                tasks_started=started.get(bucket, 0),
                tasks_shipped=shipped.get(bucket, 0),
                prs_merged=merged.get(bucket, 0),
            )
            for bucket in time_buckets.iter_buckets(date_from, date_to, granularity)
        )

    @staticmethod
    def _per_bucket(queryset, bucket_expr, count_expr) -> dict[date, int]:
        # The explicit order_by matters: these models carry a default
        # ordering, and without it Django folds those columns into the
        # GROUP BY and the buckets fragment.
        rows = (
            queryset.annotate(bucket=bucket_expr)
            .values('bucket')
            .annotate(n=count_expr)
            .order_by('bucket')
        )
        return {
            time_buckets.as_bucket_date(row['bucket']): row['n']
            for row in rows
            if row['bucket'] is not None
        }
