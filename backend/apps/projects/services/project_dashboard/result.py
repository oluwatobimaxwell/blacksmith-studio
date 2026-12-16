"""The dashboard read model, as frozen values the serializer renders."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import TYPE_CHECKING
from uuid import UUID

if TYPE_CHECKING:
    # Only named: the projects services load before the deployments app is ready.
    from apps.deployments.services.deploy_figures import DeployFigures


@dataclass(frozen=True)
class SprintVelocity:
    """One sprint live during the window: its whole scope as
    `planned`, and what was done inside the window as `shipped`."""

    sprint_id: UUID
    number: int
    code: str
    name: str
    status: str
    start_date: date
    end_date: date
    planned: int
    shipped: int


@dataclass(frozen=True)
class DeliveryMetrics:
    sprints_completed: int
    """Scope of every sprint live in the window, the bars' planned sum."""
    tasks_planned: int
    tasks_shipped: int
    velocity: tuple[SprintVelocity, ...]


@dataclass(frozen=True)
class ReviewOutcomes:
    approved: int
    changes_requested: int
    pending_or_incomplete: int


@dataclass(frozen=True)
class CodeMetrics:
    prs_opened: int
    prs_merged: int
    review_outcomes: ReviewOutcomes


@dataclass(frozen=True)
class CycleTime:
    median_hours: float | None
    p90_hours: float | None
    sample_size: int


@dataclass(frozen=True)
class WorkInProgress:
    sprint_id: UUID
    sprint_number: int
    sprint_name: str
    todo: int
    in_progress: int
    in_review: int
    blocked: int


@dataclass(frozen=True)
class ThroughputPoint:
    bucket: date
    tasks_started: int
    tasks_shipped: int
    prs_merged: int


@dataclass(frozen=True)
class FlowMetrics:
    cycle_time: CycleTime
    wip: WorkInProgress | None
    throughput: tuple[ThroughputPoint, ...]


@dataclass(frozen=True)
class ProductionDeploys:
    """How production delivered: the environment the project's production deploys go to, by its name."""

    environment: str
    figures: DeployFigures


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
