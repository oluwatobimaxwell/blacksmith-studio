"""`ProjectDashboardService` — the read model behind a professional
project's home page.

One window, four groups: what the team delivered (sprints, tasks,
velocity per sprint), what happened to the code (PRs, review
outcomes), how work flows (cycle time, what is in flight right
now, how long tickets sit in each status, throughput over time),
and how production deployed. Each group has its own builder so the
queries for one stay readable on their own; this class only owns
the window and the composition.
"""

from __future__ import annotations

from utils import time_buckets

from apps.projects.services.project_dashboard.code import CodeMetricsBuilder
from apps.projects.services.project_dashboard.delivery import DeliveryMetricsBuilder
from apps.projects.services.project_dashboard.deploys import DeployMetricsBuilder
from apps.projects.services.project_dashboard.flow.flow_metrics_builder import FlowMetricsBuilder
from apps.projects.services.project_dashboard.query import ProjectDashboardQuery
from apps.projects.services.project_dashboard.result.project_dashboard import ProjectDashboard


class ProjectDashboardService:
    def build(self, *, query: ProjectDashboardQuery) -> ProjectDashboard:
        start, end = time_buckets.window_bounds(query.date_from, query.date_to)
        granularity = time_buckets.granularity_for(query.date_from, query.date_to)
        return ProjectDashboard(
            date_from=query.date_from,
            date_to=query.date_to,
            granularity=granularity,
            delivery=DeliveryMetricsBuilder().build(
                project=query.project, start=start, end=end,
                date_from=query.date_from, date_to=query.date_to,
            ),
            code=CodeMetricsBuilder().build(project=query.project, start=start, end=end),
            flow=FlowMetricsBuilder().build(
                project=query.project, start=start, end=end,
                date_from=query.date_from, date_to=query.date_to,
                granularity=granularity,
            ),
            deploys=DeployMetricsBuilder().build(project=query.project, start=start, end=end),
        )
