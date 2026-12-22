from __future__ import annotations

from collections import defaultdict
from datetime import datetime

from apps.projects.models import Project
from apps.projects.services.project_dashboard.result.stage_time import StageTime
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.task_history.status_stays import StatusStays
from utils.median_and_p90 import median_and_p90


class StageTimeMeasure:
    """Per status, in board order. A draft is held back, and done or cancelled is where work ends."""

    STAGES: tuple[str, ...] = tuple(
        status
        for status in TaskStatus.values
        if status not in (TaskStatus.DRAFT, TaskStatus.DONE, TaskStatus.CANCELLED)
    )

    def measure(self, *, project: Project, start: datetime, end: datetime) -> tuple[StageTime, ...]:
        stays = StatusStays().ended_within(tasks=Task.objects.filter(sprint__project=project), start=start, end=end)
        hours: dict[str, list[float]] = defaultdict(list)
        for stay in stays:
            hours[stay.status].append(stay.hours)
        return tuple(self._stage(status, sorted(hours[status])) for status in self.STAGES if hours[status])

    @staticmethod
    def _stage(status: str, ordered: list[float]) -> StageTime:
        median, p90 = median_and_p90(ordered)
        return StageTime(status=status, median_hours=median, p90_hours=p90, sample_size=len(ordered))
