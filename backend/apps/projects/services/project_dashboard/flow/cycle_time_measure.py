from __future__ import annotations

from datetime import datetime

from django.db.models import OuterRef, Subquery

from apps.projects.models import Project
from apps.projects.services.project_dashboard.result.cycle_time import CycleTime
from apps.sprints.models import BUILDING_STATUSES, Task, TaskStatus, TaskStatusChange
from utils.median_and_p90 import median_and_p90


class CycleTimeMeasure:
    def measure(self, *, project: Project, start: datetime, end: datetime) -> CycleTime:
        # A task with no start on record (it skipped the building status, or
        # started before the history was kept) falls back to its creation.
        first_start = (
            TaskStatusChange.objects.filter(task=OuterRef('pk'), to_status__in=BUILDING_STATUSES)
            .order_by('changed_at')
            .values('changed_at')[:1]
        )
        rows = (
            Task.objects.filter(
                sprint__project=project,
                status=TaskStatus.DONE,
                completed_at__gte=start,
                completed_at__lt=end,
            )
            .annotate(_started_at=Subquery(first_start))
            .values_list('created_at', '_started_at', 'completed_at')
        )
        hours = sorted(
            max(0.0, (completed - (started or created)).total_seconds() / 3600) for created, started, completed in rows
        )
        if not hours:
            return CycleTime(median_hours=None, p90_hours=None, sample_size=0)
        median, p90 = median_and_p90(hours)
        return CycleTime(median_hours=median, p90_hours=p90, sample_size=len(hours))
