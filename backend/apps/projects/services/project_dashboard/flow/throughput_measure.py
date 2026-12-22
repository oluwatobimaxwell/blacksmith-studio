from __future__ import annotations

from datetime import date, datetime

from django.db.models import Count

from apps.github.models import PullRequest, PullRequestStatus
from apps.projects.models import Project
from apps.projects.services.project_dashboard.result.throughput_point import ThroughputPoint
from apps.sprints.models import SprintEvent, SprintEventAction, Task, TaskStatus
from utils import time_buckets


class ThroughputMeasure:
    def measure(
        self,
        *,
        project: Project,
        start: datetime,
        end: datetime,
        date_from: date,
        date_to: date,
        granularity: str,
    ) -> tuple[ThroughputPoint, ...]:
        trunc = time_buckets.trunc_for(granularity)
        started = self._per_bucket(
            SprintEvent.objects.filter(
                sprint__project=project,
                action=SprintEventAction.TASK_STATUS_CHANGED,
                payload__to=TaskStatus.IN_PROGRESS,
                created_at__gte=start,
                created_at__lt=end,
            ),
            trunc('created_at'),
            Count('task_id', distinct=True),
        )
        shipped = self._per_bucket(
            Task.objects.filter(
                sprint__project=project,
                status=TaskStatus.DONE,
                completed_at__gte=start,
                completed_at__lt=end,
            ),
            trunc('completed_at'),
            Count('id'),
        )
        merged = self._per_bucket(
            PullRequest.objects.filter(
                project=project,
                status=PullRequestStatus.MERGED,
                merged_at__gte=start,
                merged_at__lt=end,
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
        rows = queryset.annotate(bucket=bucket_expr).values('bucket').annotate(n=count_expr).order_by('bucket')
        return {time_buckets.as_bucket_date(row['bucket']): row['n'] for row in rows if row['bucket'] is not None}
