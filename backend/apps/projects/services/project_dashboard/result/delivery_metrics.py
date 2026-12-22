from __future__ import annotations

from dataclasses import dataclass

from apps.projects.services.project_dashboard.result.sprint_velocity import SprintVelocity


@dataclass(frozen=True)
class DeliveryMetrics:
    sprints_completed: int
    """Scope of every sprint live in the window, the bars' planned sum."""
    tasks_planned: int
    tasks_shipped: int
    velocity: tuple[SprintVelocity, ...]
