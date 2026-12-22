from __future__ import annotations

from dataclasses import dataclass

from apps.projects.services.project_dashboard.result.cycle_time import CycleTime
from apps.projects.services.project_dashboard.result.stage_time import StageTime
from apps.projects.services.project_dashboard.result.throughput_point import ThroughputPoint
from apps.projects.services.project_dashboard.result.work_in_progress import WorkInProgress


@dataclass(frozen=True)
class FlowMetrics:
    cycle_time: CycleTime
    wip: WorkInProgress | None
    stage_time: tuple[StageTime, ...]
    throughput: tuple[ThroughputPoint, ...]
