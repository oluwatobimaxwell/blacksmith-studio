from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from apps.projects.services.project_dashboard.result.code_metrics import CodeMetrics
from apps.projects.services.project_dashboard.result.delivery_metrics import DeliveryMetrics
from apps.projects.services.project_dashboard.result.flow_metrics import FlowMetrics
from apps.projects.services.project_dashboard.result.production_deploys import ProductionDeploys


@dataclass(frozen=True)
class ProjectDashboard:
    date_from: date
    date_to: date
    granularity: str
    delivery: DeliveryMetrics
    code: CodeMetrics
    flow: FlowMetrics
    #: None while the project has no production environment.
    deploys: ProductionDeploys | None
