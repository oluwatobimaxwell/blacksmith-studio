from __future__ import annotations

from datetime import date, datetime

from apps.projects.models import Project
from apps.projects.services.project_dashboard.flow.cycle_time_measure import CycleTimeMeasure
from apps.projects.services.project_dashboard.flow.stage_time_measure import StageTimeMeasure
from apps.projects.services.project_dashboard.flow.throughput_measure import ThroughputMeasure
from apps.projects.services.project_dashboard.flow.work_in_progress_measure import WorkInProgressMeasure
from apps.projects.services.project_dashboard.result.flow_metrics import FlowMetrics


class FlowMetricsBuilder:
    def build(
        self,
        *,
        project: Project,
        start: datetime,
        end: datetime,
        date_from: date,
        date_to: date,
        granularity: str,
    ) -> FlowMetrics:
        return FlowMetrics(
            cycle_time=CycleTimeMeasure().measure(project=project, start=start, end=end),
            wip=WorkInProgressMeasure().measure(project=project),
            stage_time=StageTimeMeasure().measure(project=project, start=start, end=end),
            throughput=ThroughputMeasure().measure(
                project=project,
                start=start,
                end=end,
                date_from=date_from,
                date_to=date_to,
                granularity=granularity,
            ),
        )
